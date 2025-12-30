# models.py
from django.db import models
from cloudinary.models import CloudinaryField

class DepartmentCredentials(models.Model):
    department_id = models.CharField(max_length=50, primary_key=True)
    department_name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254)
    password = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'department_credentials'

class DepartmentDegree(models.Model):
    id = models.AutoField(primary_key=True)
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='department_id'  
    )
    degree_name = models.CharField(max_length=100)
    duration_years = models.IntegerField(default=4)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'department_degrees'

class DepartmentStudent(models.Model):
    id = models.AutoField(primary_key=True)
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='department_id' 
    )
    degree_id = models.ForeignKey(
        'DepartmentDegree',
        on_delete=models.CASCADE,
        db_column='degree_id'  
    )
    regno = models.CharField(max_length=50)
    name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254)
    phone = models.CharField(max_length=15)
    department_name = models.CharField(max_length=100)
    degree_name = models.CharField(max_length=100)
    start_year = models.IntegerField()
    end_year = models.IntegerField()
    blood_group = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'department_students'

class NewsletterImage(models.Model):
    image = models.ImageField(upload_to='newsletters/')
    newsletter = models.ForeignKey('Newsletter', related_name='images', on_delete=models.CASCADE)

    def __str__(self):
        return f"Image for {self.newsletter.title}"
    class Meta:
        db_table = 'dept_portal_newsletter_image'

class Newsletter(models.Model):
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('published', 'Published'),
    )

    title = models.CharField(max_length=200)
    subtitle = models.CharField(max_length=200, blank=True, null=True)
    description = models.TextField()
    url = models.URLField(max_length=500, blank=True, null=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        DepartmentCredentials,
        on_delete=models.CASCADE,
        related_name='newsletters'
    )
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='department_id',
        related_name='department_newsletters'
    )

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-created_at']
        db_table = 'dept_portal_newsletter'


# department_portal/models.py
from django.db import models
from cloudinary.models import CloudinaryField

# ... (existing models)

class DepartmentSuccessStory(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField()
    url = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(
        'DepartmentCredentials',
        on_delete=models.CASCADE,
        related_name='success_stories'
    )
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='department_id',
        related_name='department_success_stories'
    )
    expires_at = models.DateTimeField()

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = timezone.now() + datetime.timedelta(days=365)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-created_at']
        db_table = 'dept_portal_success_story'

class DepartmentSuccessStoryImage(models.Model):
    image = models.ImageField(upload_to='success_stories/')
    success_story = models.ForeignKey(
        'DepartmentSuccessStory',
        related_name='images',
        on_delete=models.CASCADE
    )

    def __str__(self):
        return f"Image for {self.success_story.title}"

    class Meta:
        db_table = 'dept_portal_success_story_image'

from django.db import models
from django.utils import timezone
from cloudinary.models import CloudinaryField

# Existing models (DepartmentCredentials, DepartmentDegree, DepartmentStudent, Newsletter, NewsletterImage, DepartmentSuccessStory, DepartmentSuccessStoryImage) assumed to exist
from django.db import models
from django.utils import timezone
from cloudinary.models import CloudinaryField

# Existing models (DepartmentCredentials, DepartmentDegree, DepartmentStudent, Newsletter, NewsletterImage, DepartmentSuccessStory, DepartmentSuccessStoryImage) assumed to exist

class DepartmentPoll(models.Model):
    question = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    deadline = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        related_name='polls',
        db_column='created_by_id'  # Explicitly match the database column
    )
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        related_name='department_polls',
        db_column='department_id'  # Already correct
    )

    class Meta:
        ordering = ['-created_at']
        db_table = 'dept_portal_poll'

    def __str__(self):
        return self.question

    @property
    def is_expired(self):
        return timezone.now() > self.deadline

class DepartmentPollOption(models.Model):
    poll = models.ForeignKey(
        'DepartmentPoll',
        related_name='options',
        on_delete=models.CASCADE
    )
    text = models.CharField(max_length=100)

    class Meta:
        db_table = 'dept_portal_poll_option'

    def __str__(self):
        return self.text

class DepartmentVote(models.Model):
    poll_option = models.ForeignKey(
        'DepartmentPollOption',
        related_name='votes',
        on_delete=models.CASCADE
    )
    department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='department_id',
        related_name='votes'
    )
    voted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('poll_option', 'department_id')
        db_table = 'dept_portal_vote'

    def __str__(self):
        return f"Vote for {self.poll_option.text} by {self.department_id.department_id}"

class StudentVote(models.Model):
    question = models.TextField()
    poll_option = models.ForeignKey(DepartmentPollOption, related_name='student_votes', on_delete=models.CASCADE)
    user = models.ForeignKey('DepartmentCredentials', on_delete=models.CASCADE)  # Adjust if user_id references a different model
    source = models.CharField(max_length=10)
    poll = models.ForeignKey(DepartmentPoll, on_delete=models.CASCADE)
    voted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'student_vote'

    def __str__(self):
        return f"Student vote for {self.poll_option.text} by {self.user.department_id}"

        
class AlumniProfiles(models.Model):
    regno = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254)
    phone = models.CharField(max_length=15)
    blood_group = models.CharField(max_length=10)
    dob = models.DateField()
    about = models.TextField()
    location = models.CharField(max_length=200)
    education_details = models.JSONField()
    experience_details = models.JSONField()
    profile_picture_url = models.CharField(max_length=255)
    avatar_config = models.JSONField()
    linkedin_url = models.CharField(max_length=255)
    github_url = models.CharField(max_length=255)
    portfolio_url = models.CharField(max_length=255)
    department_id = models.CharField(max_length=50)
    degree_id = models.BigIntegerField()

    class Meta:
        db_table = 'alumni_profiles'

    def __str__(self):
        return self.name


from django.db import models
from cloudinary.models import CloudinaryField

# Existing models (not shown for brevity): DepartmentCredentials, DepartmentDegree, DepartmentStudent, Newsletter, NewsletterImage, etc.

class JobPosts(models.Model):
    id = models.AutoField(primary_key=True)
    user_email = models.EmailField(max_length=254)
    company_name = models.CharField(max_length=200)
    location = models.CharField(max_length=200)
    company_website = models.URLField(max_length=255, blank=True, null=True)
    job_id = models.CharField(max_length=50)
    job_title = models.CharField(max_length=100)
    job_type = models.CharField(max_length=50)
    application_deadline = models.DateField()
    job_description = models.TextField()
    experience_min = models.IntegerField()
    experience_max = models.IntegerField()
    salary_min = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    salary_max = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    salary_negotiable = models.BooleanField(default=False)
    is_paid_internship = models.BooleanField(default=False)
    stipend_min = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stipend_max = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stipend_based_on_performance = models.BooleanField(default=False)
    duration_value = models.IntegerField(null=True, blank=True)
    duration_type = models.CharField(max_length=10, blank=True, null=True)
    skills = models.JSONField()
    qualifications = models.TextField()
    application_email = models.EmailField(max_length=254, blank=True, null=True)
    application_url = models.URLField(max_length=255, blank=True, null=True)
    application_image = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    job_image = models.CharField(max_length=255, blank=True, null=True)
    department_id = models.CharField(max_length=50)
    degree_id = models.BigIntegerField()

    class Meta:
        db_table = 'job_posts'

    def __str__(self):
        return f"{self.job_title} at {self.company_name}"

class VerifiedJob(models.Model):
    id = models.AutoField(primary_key=True)
    job_id = models.CharField(max_length=50)
    verified_at = models.DateTimeField(auto_now_add=True)
    verified_by_department_id = models.ForeignKey(
        'DepartmentCredentials',
        to_field='department_id',
        on_delete=models.CASCADE,
        db_column='verified_by_department_id'
    )

    class Meta:
        db_table = 'verified_jobs'

class AlumniFeedback(models.Model):
    user_email = models.CharField(max_length=255, db_column='user_email')
    category = models.CharField(max_length=100)
    rating = models.IntegerField()
    comment = models.TextField()
    created_at = models.DateTimeField(db_column='created_at')
    is_read = models.BooleanField(default=False, db_column='is_read')
    is_flagged = models.BooleanField(default=False, db_column='is_flagged')
    for_admin = models.BooleanField(default=False, db_column='for_admin')
    for_dept = models.BooleanField(default=False, db_column='for_dept')
    department_id = models.CharField(max_length=50, db_column='department_id')
    degree_id = models.BigIntegerField(db_column='degree_id')
    user_name = models.CharField(max_length=100, db_column='user_name')

    class Meta:
        db_table = 'alumni_feedback'
        ordering = ['-created_at']

    def __str__(self):
        return f"Feedback from {self.user_name} ({self.category})"
    
    @property
    def date(self):
        return self.created_at.strftime('%Y-%m-%d')