import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from dotenv import load_dotenv

load_dotenv()

from .database import Base, engine, get_db, SessionLocal
from .models import User, AssistanceRequest, Donation
from .schemas import RegisterIn, LoginIn, TokenOut, UserOut, RequestIn, RequestOut, StatusIn, DonationIn, DonationOut
from .auth import hash_password, verify_password, create_token, get_current_user, require_admin
from .services import classify_request, upload_to_s3

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@wintercare.local").first():
            admin = User(name="WinterCare Admin", email="admin@wintercare.local",
                         hashed_password=hash_password("WinterCare123!"), role="admin")
            db.add(admin)
            db.commit()
        if db.query(AssistanceRequest).count() == 0:
            db.add_all([
                AssistanceRequest(user_id=1, title="Warm blankets for family", category="Blankets",
                    description="Need two blankets for a family during the cold nights.", city="Hyderabad",
                    quantity=2, priority="Normal", ai_reason="Demo request; review required.", status="Pending"),
                AssistanceRequest(user_id=1, title="Warm clothes for elderly person", category="Warm clothing",
                    description="An elderly person needs warm clothing and a blanket.", city="Vijayawada",
                    quantity=1, priority="High", ai_reason="Possible vulnerability; human review required.", status="Under Review")
            ])
            db.commit()
        if db.query(Donation).count() == 0:
            db.add_all([
                Donation(user_id=1, item_name="Woollen blankets", category="Blankets", quantity=5,
                         city="Hyderabad", description="Clean blankets available for collection."),
                Donation(user_id=1, item_name="Winter jackets", category="Warm clothing", quantity=8,
                         city="Vijayawada", description="Gently used jackets in good condition.")
            ])
            db.commit()
    finally:
        db.close()
    yield

app = FastAPI(title="WinterCare API", version="1.0.0", lifespan=lifespan)
origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "app": "WinterCare API"}

@app.post("/api/auth/register", response_model=TokenOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "An account with this email already exists")
    user = User(name=data.name.strip(), email=email, hashed_password=hash_password(data.password), role="user")
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_token(user.id), "user": user}

@app.post("/api/auth/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_token(user.id), "user": user}

@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user

@app.get("/api/requests", response_model=list[RequestOut])
def list_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(AssistanceRequest)
    if user.role != "admin":
        query = query.filter(AssistanceRequest.user_id == user.id)
    return query.order_by(AssistanceRequest.created_at.desc()).all()

@app.post("/api/requests", response_model=RequestOut, status_code=201)
def create_request(data: RequestIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    category, priority, reason = classify_request(data.title, data.category, data.description)
    item = AssistanceRequest(user_id=user.id, title=data.title.strip(), category=category,
        description=data.description.strip(), city=data.city.strip(), quantity=data.quantity,
        priority=priority, ai_reason=reason)
    db.add(item); db.commit(); db.refresh(item)
    return item

@app.patch("/api/requests/{request_id}/status", response_model=RequestOut)
def update_request_status(request_id: int, data: StatusIn, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    allowed = {"Pending", "Under Review", "Approved", "Fulfilled", "Rejected"}
    if data.status not in allowed:
        raise HTTPException(400, "Invalid status")
    item = db.query(AssistanceRequest).filter(AssistanceRequest.id == request_id).first()
    if not item:
        raise HTTPException(404, "Request not found")
    item.status = data.status
    db.commit(); db.refresh(item)
    return item

@app.get("/api/donations", response_model=list[DonationOut])
def list_donations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Donation).order_by(Donation.created_at.desc()).all()

@app.post("/api/donations", response_model=DonationOut, status_code=201)
def create_donation(data: DonationIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = Donation(user_id=user.id, **data.model_dump())
    db.add(item); db.commit(); db.refresh(item)
    return item

@app.get("/api/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role == "admin":
        requests_q = db.query(AssistanceRequest)
    else:
        requests_q = db.query(AssistanceRequest).filter(AssistanceRequest.user_id == user.id)
    total_requests = requests_q.count()
    pending = requests_q.filter(AssistanceRequest.status == "Pending").count()
    fulfilled = requests_q.filter(AssistanceRequest.status == "Fulfilled").count()
    donations = db.query(Donation).count()
    return {"total_requests": total_requests, "pending_requests": pending,
            "fulfilled_requests": fulfilled, "donations_listed": donations}

@app.post("/api/uploads/donation-image")
async def upload_donation_image(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    allowed = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed:
        raise HTTPException(400, "Only JPG, PNG, or WEBP images are allowed")
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(400, "Image must be 5 MB or smaller")
    try:
        url = upload_to_s3(content, file.filename or "donation-image", file.content_type)
    except Exception:
        raise HTTPException(503, "S3 upload failed. Check AWS credentials, bucket, and permissions.")
    if not url:
        raise HTTPException(400, "S3 is not configured. Set S3_BUCKET_NAME to enable image uploads.")
    return {"image_url": url}
