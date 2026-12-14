from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    workshop_name = Column(String(150), default="Local Repair Workshop")
    city = Column(String(80), default="Pune")
    preferred_language = Column(String(10), default="en")  # en | hi | mr
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime, default=utc_now)

    projects = relationship("ScanProject", back_populates="owner")


class ScanProject(Base):
    __tablename__ = "scan_projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(160), nullable=False)
    category = Column(String(60), nullable=False)  # cabinet_knob | plastic_clip | mechanical_cap | simple_latch
    template_id = Column(String(60), nullable=False)
    status = Column(String(40), default="scanned")  # scanned | modeled | printed | verified | safety_blocked
    confidence = Column(Float, default=0.0)
    is_demo_data = Column(Boolean, default=False)
    measurements_json = Column(JSON, default=dict)
    parameters_json = Column(JSON, default=dict)
    safety_status = Column(String(40), default="safe")  # safe | restricted | review_required
    safety_reason = Column(Text, default="")
    stl_filename = Column(String(255), nullable=True)
    threemf_filename = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    owner = relationship("User", back_populates="projects")
    verifications = relationship("FitVerification", back_populates="project")
    print_jobs = relationship("PrintJob", back_populates="project")


class DesignLibraryItem(Base):
    __tablename__ = "design_library"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(160), nullable=False)
    category = Column(String(60), nullable=False)
    template_id = Column(String(60), nullable=False)
    measurements_json = Column(JSON, default=dict)
    recommended_material = Column(String(40), default="PETG")
    version = Column(String(20), default="1.0")
    verification_status = Column(String(40), default="verified")  # verified | community | pending_review
    creator_name = Column(String(120), default="Mistri Print Community")
    creator_city = Column(String(80), default="India")
    license_type = Column(String(60), default="CC-BY-4.0 (Repair Use)")
    downloads = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)


class PrintJob(Base):
    __tablename__ = "print_jobs"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("scan_projects.id"), nullable=True)
    part_title = Column(String(160), nullable=False)
    printer_name = Column(String(100), default="Creality Ender-3 V3")
    material = Column(String(40), default="PETG")
    layer_height_mm = Column(Float, default=0.2)
    infill_percent = Column(Integer, default=40)
    orientation = Column(String(60), default="flat_base_down")
    estimated_minutes = Column(Integer, default=42)
    estimated_grams = Column(Float, default=14.5)
    status = Column(String(40), default="exported")  # exported | queued | printing | completed
    created_at = Column(DateTime, default=utc_now)

    project = relationship("ScanProject", back_populates="print_jobs")


class FitVerification(Base):
    __tablename__ = "fit_verifications"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("scan_projects.id"), nullable=True)
    part_title = Column(String(160), nullable=False)
    tolerance_mm = Column(Float, default=0.5)
    original_dims_json = Column(JSON, default=dict)
    printed_dims_json = Column(JSON, default=dict)
    max_deviation_mm = Column(Float, default=0.0)
    passed = Column(Boolean, default=False)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now)

    project = relationship("ScanProject", back_populates="verifications")
