from django.urls import path, include
from django.utils.module_loading import import_string
from django.views.decorators.csrf import csrf_exempt
from .views import NewsletterViewSet, DepartmentSuccessStoryViewSet


def lazy_view(dotted_path):
    """Return a callable that imports the real view only when called."""
    @csrf_exempt
    def _callable(request, *args, **kwargs):
        view = import_string(dotted_path)
        return view(request, *args, **kwargs)
    return _callable

# Use lazy_view to avoid importing heavy dependencies at module import time.
urlpatterns = [
    path('verify-department-id/', lazy_view('dept_portal.views.verify_department_id'), name='verify_department_id'),
    path('suggest-department-id/', lazy_view('dept_portal.views.suggest_department_id'), name='suggest_department_id'),
    path('send-otp/', lazy_view('dept_portal.views.send_otp'), name='send_otp'),
    path('verify-otp/', lazy_view('dept_portal.views.verify_otp'), name='verify_otp'),
    path('set-password/', lazy_view('dept_portal.views.set_password'), name='set_password'),
    path('login/', lazy_view('dept_portal.views.login'), name='login'),
    path('send-forgot-otp/', lazy_view('dept_portal.views.send_forgot_otp'), name='send_forgot_otp'),
    path('verify-forgot-otp/', lazy_view('dept_portal.views.verify_forgot_otp'), name='verify_forgot_otp'),
    path('reset-password/', lazy_view('dept_portal.views.reset_password'), name='reset_password'),
    path('get-csrf-token/', lazy_view('dept_portal.views.get_csrf_token'), name='get_csrf_token'),
    path('check-password-set/', lazy_view('dept_portal.views.check_password_set'), name='check_password_set'),
    path('add-degree/', lazy_view('dept_portal.views.add_degree'), name='add_degree'),
    path('get-degrees/', lazy_view('dept_portal.views.get_degrees'), name='get_degrees'),
    path('add-student/', lazy_view('dept_portal.views.add_student'), name='add_student'),
    path('get-students/', lazy_view('dept_portal.views.get_students'), name='get_students'),
    path('update-student/', lazy_view('dept_portal.views.update_student'), name='update_student'),
    path('delete-student/', lazy_view('dept_portal.views.delete_student'), name='delete_student'),
    path('upload-students-excel/', lazy_view('dept_portal.views.upload_students_excel'), name='upload_students_excel'),
    path('download-students-excel/', lazy_view('dept_portal.views.download_students_excel'), name='download_students_excel'),
    path('download-students-pdf/', lazy_view('dept_portal.views.download_students_pdf'), name='download_students_pdf'),
    path('logout/', lazy_view('dept_portal.views.logout'), name='logout'),
    path('polls/', lazy_view('dept_portal.views.poll_list_create'), name='poll_list_create'),
    path('polls/<int:poll_id>/', lazy_view('dept_portal.views.update_poll'), name='update_poll'),
    path('polls/<int:poll_id>/vote/', lazy_view('dept_portal.views.vote_poll'), name='vote_poll'),
    path('polls/<int:poll_id>/move-to-past/', lazy_view('dept_portal.views.move_to_past'), name='move_to_past'),
    path('polls/<int:poll_id>/delete/', lazy_view('dept_portal.views.delete_poll'), name='delete_poll'),
    path('polls/delete-all/', lazy_view('dept_portal.views.delete_all_polls'), name='delete_all_polls'),
    path('department-votes/', lazy_view('dept_portal.views.get_department_votes'), name='get_department_votes'),
    # router and viewset endpoints are temporarily disabled to avoid importing view code here
    path('edit-degree/', lazy_view('dept_portal.views.edit_degree'), name='edit_degree'),
    path('delete-degree/', lazy_view('dept_portal.views.delete_degree'), name='delete_degree'),
    path('delete-all-degrees/', lazy_view('dept_portal.views.delete_all_degrees'), name='delete_all_degrees'),
    path('delete-all-students/', lazy_view('dept_portal.views.delete_all_students'), name='delete_all_students'),
    path('download-student-template/', lazy_view('dept_portal.views.download_student_template'), name='download_student_template'),
    path('get-total-degrees/', lazy_view('dept_portal.views.get_total_degrees'), name='get_total_degrees'),
    path('get-active-alumni-count/', lazy_view('dept_portal.views.get_active_alumni_count'), name='get_active_alumni_count'),
    path('get-total-jobs-posted/', lazy_view('dept_portal.views.get_total_jobs_posted'), name='get_total_jobs_posted'),
    path('get-jobs-by-company-and-location/', lazy_view('dept_portal.views.get_jobs_by_company_and_location'), name='get_jobs_by_company_and_location'),
    path('get-active-students/', lazy_view('dept_portal.views.get_active_students'), name='get_active_students'),
    path('get-pending-jobs/', lazy_view('dept_portal.views.get_pending_jobs'), name='get_pending_jobs'),
    path('verify-job/', lazy_view('dept_portal.views.verify_job'), name='verify_job'),
    path('get-verified-jobs/', lazy_view('dept_portal.views.get_verified_jobs'), name='get_verified_jobs'),
    path('get-past-jobs/', lazy_view('dept_portal.views.get_past_jobs'), name='get_past_jobs'),
    path('delete-job/', lazy_view('dept_portal.views.delete_job'), name='delete_job'),
    path('delete-all-past-jobs/', lazy_view('dept_portal.views.delete_all_past_jobs'), name='delete_all_past_jobs'),
    path('check-auth/', lazy_view('dept_portal.views.check_auth'), name='check_auth'),
    path('get-alumni-and-jobs/', lazy_view('dept_portal.views.get_alumni_and_jobs'), name='get_alumni_and_jobs'),
    path('feedbacks/', lazy_view('dept_portal.views.feedback_list'), name='feedback_list'),
    path('feedbacks/<int:pk>/', lazy_view('dept_portal.views.feedback_detail'), name='feedback_detail'),
    path('feedbacks/<int:pk>/delete/', lazy_view('dept_portal.views.feedback_delete'), name='feedback_delete'),
    path('feedbacks/bulk-read/', lazy_view('dept_portal.views.bulk_mark_read'), name='bulk_mark_read'),
    path('feedbacks/bulk-delete/', lazy_view('dept_portal.views.bulk_delete'), name='bulk_delete'),
    # Newsletter endpoints
    path('newsletters/', NewsletterViewSet.as_view({'get': 'list', 'post': 'create'}), name='newsletters'),
    path('newsletters/<int:pk>/', NewsletterViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}), name='newsletter-detail'),
    path('newsletters/delete-all/', NewsletterViewSet.as_view({'delete': 'delete_all'}), name='newsletters-delete-all'),
    # Success Stories endpoints
    path('success-stories/', DepartmentSuccessStoryViewSet.as_view({'get': 'list', 'post': 'create'}), name='success-stories'),
    path('success-stories/<int:pk>/', DepartmentSuccessStoryViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}), name='success-story-detail'),
    path('success-stories/delete-all/', DepartmentSuccessStoryViewSet.as_view({'delete': 'delete_all'}), name='success-stories-delete-all'),
]
