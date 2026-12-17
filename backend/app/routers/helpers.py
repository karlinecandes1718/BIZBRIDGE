from typing import Optional

from app.models import Candidate, Job
from app.schemas import JobOut
from app.utils import compute_skill_match, format_salary_display, is_job_new


def to_job_out(
    job: Job,
    candidate: Optional[Candidate] = None,
    applied_job_ids: Optional[set] = None,
    application_count: Optional[int] = None,
) -> JobOut:
    out = JobOut(
        job_id=job.job_id,
        merchant_id=job.merchant_id,
        title=job.title,
        role_category=job.role_category,
        description=job.description,
        company=job.company,
        location=job.location,
        job_type=job.job_type,
        salary_min=job.salary_min,
        salary_max=job.salary_max,
        salary_period=job.salary_period,
        duration_months=job.duration_months,
        fresher_friendly=job.fresher_friendly,
        salary_display=format_salary_display(job),
        experience=job.experience,
        required_skills=job.required_skills,
        status=job.status,
        is_new=is_job_new(job.created_at),
        created_at=job.created_at,
        application_count=application_count,
    )
    if candidate:
        out.match_percentage = compute_skill_match(candidate.skills, job.required_skills)
        out.has_applied = job.job_id in (applied_job_ids or set())
    return out
