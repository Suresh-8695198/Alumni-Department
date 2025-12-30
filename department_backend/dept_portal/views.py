from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .utils import generate_otp, send_otp_email
from .models import DepartmentCredentials
import json
import bcrypt
import logging

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def verify_department_id(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            if not dept_id:
                logger.error("verify_department_id: Missing department_id in request")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)
            logger.debug(f"verify_department_id: Received request for department_id={dept_id}")
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT department_id, department_name, email FROM admin_portal_department WHERE department_id = %s",
                    [dept_id]
                )
                result = cursor.fetchone()
            if result:
                logger.debug(f"verify_department_id: Found department_id={dept_id}")
                return JsonResponse({
                    'status': 'success',
                    'department_id': result[0],
                    'department_name': result[1],
                    'email': result[2]
                })
            logger.warning(f"verify_department_id: Invalid department_id={dept_id}")
            return JsonResponse({'status': 'error', 'message': 'Invalid Department ID'}, status=400)
        except json.JSONDecodeError:
            logger.error("verify_department_id: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"verify_department_id: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def suggest_department_id(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            prefix = data.get('prefix', '').upper()
            logger.debug(f"suggest_department_id: Processing prefix={prefix}")
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT department_id FROM admin_portal_department WHERE department_id LIKE %s LIMIT 5",
                    [f'{prefix}%']
                )
                suggestions = [row[0] for row in cursor.fetchall()]
            return JsonResponse({'suggestions': suggestions})
        except json.JSONDecodeError:
            logger.error("suggest_department_id: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"suggest_department_id: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def send_otp(request):
    logger.debug(f"send_otp: Received {request.method} request")
    if request.method == 'OPTIONS':
        logger.debug("send_otp: Handling OPTIONS request")
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            logger.debug(f"send_otp: Processing POST request with body: {request.body}")
            data = json.loads(request.body)
            email = data.get('email')
            dept_id = data.get('department_id')
            dept_name = data.get('department_name')
            if not all([email, dept_id, dept_name]):
                logger.error(f"send_otp: Missing required fields: email={email}, dept_id={dept_id}, dept_name={dept_name}")
                return JsonResponse({'status': 'error', 'message': 'Missing required fields'}, status=400)
            logger.debug(f"send_otp: Processing for dept_id={dept_id}, email={email}, session_key={request.session.session_key}")
            otp = str(generate_otp())
            try:
                send_otp_email(email, otp)
                logger.debug(f"send_otp: OTP email sent to {email}")
            except Exception as e:
                logger.error(f"send_otp: Failed to send email to {email}: {str(e)}")
                return JsonResponse({'status': 'error', 'message': 'Failed to send OTP email'}, status=500)
            
            request.session['otp'] = otp
            request.session['department_id'] = dept_id
            request.session['department_name'] = dept_name
            request.session['email'] = email
            request.session.modified = True
            
            logger.debug(f"send_otp: Stored OTP={otp} in session_key={request.session.session_key}")
            return JsonResponse({'status': 'success', 'message': 'OTP sent successfully'})
        except json.JSONDecodeError:
            logger.error("send_otp: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"send_otp: Unexpected error: {type(e).__name__}: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    logger.warning(f"send_otp: Invalid method {request.method}")
    return HttpResponse(status=405)

@csrf_exempt
def verify_otp(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            otp = data.get('otp')
            if not otp:
                logger.error("verify_otp: Missing OTP in request")
                return JsonResponse({'status': 'error', 'message': 'OTP is required'}, status=400)
            logger.debug(f"verify_otp: Verifying OTP={otp}, stored_otp={request.session.get('otp')}, session_key={request.session.session_key}")
            if str(otp).strip() == str(request.session.get('otp')).strip():
                logger.debug("verify_otp: OTP verified successfully")
                return JsonResponse({'status': 'success', 'message': 'OTP verified'})
            logger.warning(f"verify_otp: Invalid OTP provided, submitted={otp}, stored={request.session.get('otp')}")
            return JsonResponse({'status': 'error', 'message': 'Invalid OTP'}, status=400)
        except json.JSONDecodeError:
            logger.error("verify_otp: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"verify_otp: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def set_password(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            password = data.get('password')
            confirm_password = data.get('confirm_password')
            if not password or not confirm_password:
                logger.error("set_password: Missing password fields in request")
                return JsonResponse({'status': 'error', 'message': 'Password fields are required'}, status=400)
            if password != confirm_password:
                logger.warning("set_password: Passwords do not match")
                return JsonResponse({'status': 'error', 'message': 'Passwords do not match'}, status=400)
            
            dept_id = request.session.get('department_id')
            dept_name = request.session.get('department_name')
            email = request.session.get('email')
            if not all([dept_id, dept_name, email]):
                logger.error("set_password: Missing session data")
                return JsonResponse({'status': 'error', 'message': 'Session data missing'}, status=400)
            
            logger.debug(f"set_password: Setting password for dept_id={dept_id}")
            hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            
            dept_cred, created = DepartmentCredentials.objects.get_or_create(
                department_id=dept_id,
                defaults={
                    'department_name': dept_name,
                    'email': email,
                    'password': hashed_password
                }
            )
            
            if not created:
                dept_cred.password = hashed_password
                dept_cred.save()
            
            return JsonResponse({'status': 'success', 'message': 'Password set successfully'})
        except json.JSONDecodeError:
            logger.error("set_password: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"set_password: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

    
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials
import json
import bcrypt
import logging

logger = logging.getLogger(__name__)

@csrf_exempt
def login(request):
    if request.method == 'OPTIONS':
        logger.debug("login: Handling OPTIONS request")
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            password = data.get('password')
            if not dept_id or not password:
                logger.error(f"login: Missing department_id or password in request: {data}")
                return JsonResponse({'status': 'error', 'message': 'Department ID and password are required'}, status=400)
            
            logger.debug(f"login: Attempting login for dept_id={dept_id}")

            # Ensure session is created
            if not request.session.session_key:
                request.session.create()
                logger.debug(f"login: Created new session, session_key={request.session.session_key}")
            else:
                logger.debug(f"login: Using existing session, session_key={request.session.session_key}")

            try:
                dept_cred = DepartmentCredentials.objects.get(department_id=dept_id)
                if dept_cred.password and bcrypt.checkpw(password.encode('utf-8'), dept_cred.password.encode('utf-8')):
                    request.session['department_id'] = dept_cred.department_id
                    request.session['department_name'] = dept_cred.department_name
                    request.session['email'] = dept_cred.email
                    request.session.modified = True
                    request.session.save()
                    logger.info(f"login: Successful login for dept_id={dept_cred.department_id}, session_key={request.session.session_key}")
                    logger.debug(f"login: Session data set: {dict(request.session)}")
                    return JsonResponse({
                        'status': 'success',
                        'department_id': dept_cred.department_id,
                        'department_name': dept_cred.department_name,
                        'email': dept_cred.email,
                        'session_key': request.session.session_key,
                    })
                logger.warning(f"login: Invalid credentials for dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Invalid credentials'}, status=400)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"login: Department not registered, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not registered'}, status=400)
        except json.JSONDecodeError:
            logger.error("login: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"login: Unexpected error: {type(e).__name__}: {str(e)}, session_key={request.session.session_key}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    logger.warning(f"login: Invalid method {request.method}")
    return HttpResponse(status=405)

@csrf_exempt
def send_forgot_otp(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            email = data.get('email')
            if not email:
                return JsonResponse({'status': 'error', 'message': 'Email is required'}, status=400)
            try:
                dept = DepartmentCredentials.objects.get(email=email)
                otp = generate_otp()
                send_otp_email(email, otp)
                request.session['forgot_otp'] = otp
                request.session['forgot_email'] = email
                request.session.modified = True
                logger.info(f"send_forgot_otp: OTP sent to {email}")
                return JsonResponse({'status': 'success', 'message': 'OTP sent'})
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"send_forgot_otp: Email not found: {email}")
                return JsonResponse({'status': 'error', 'message': 'Email not found'}, status=400)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"send_forgot_otp: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def verify_forgot_otp(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            otp = data.get('otp')
            if not otp:
                return JsonResponse({'status': 'error', 'message': 'OTP is required'}, status=400)
            if request.session.get('forgot_otp') == otp:
                request.session['forgot_verified'] = True
                request.session.modified = True
                logger.info("verify_forgot_otp: OTP verified")
                return JsonResponse({'status': 'success'})
            logger.warning("verify_forgot_otp: Invalid OTP")
            return JsonResponse({'status': 'error', 'message': 'Invalid OTP'}, status=400)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"verify_forgot_otp: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def reset_password(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            if not request.session.get('forgot_verified'):
                return JsonResponse({'status': 'error', 'message': 'OTP not verified'}, status=400)
            data = json.loads(request.body)
            password = data.get('password')
            if not password:
                return JsonResponse({'status': 'error', 'message': 'Password is required'}, status=400)
            email = request.session.get('forgot_email')
            if not email:
                return JsonResponse({'status': 'error', 'message': 'Session expired'}, status=400)
            dept = DepartmentCredentials.objects.get(email=email)
            hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
            dept.password = hashed.decode('utf-8')
            dept.save()
            # Clear session
            if 'forgot_otp' in request.session:
                del request.session['forgot_otp']
            if 'forgot_email' in request.session:
                del request.session['forgot_email']
            if 'forgot_verified' in request.session:
                del request.session['forgot_verified']
            request.session.modified = True
            logger.info(f"reset_password: Password reset for {email}")
            return JsonResponse({'status': 'success'})
        except DepartmentCredentials.DoesNotExist:
            return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=400)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"reset_password: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials
import logging

logger = logging.getLogger(__name__)



@csrf_exempt
def get_csrf_token(request):
    if request.method == 'GET':
        from django.middleware.csrf import get_token
        return JsonResponse({'csrfToken': get_token(request)})
    return HttpResponse(status=405)

@csrf_exempt
def check_password_set(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            if not dept_id:
                logger.error("check_password_set: Missing department_id in request")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)
            logger.debug(f"check_password_set: Checking password for dept_id={dept_id}")
            try:
                dept_cred = DepartmentCredentials.objects.get(department_id=dept_id)
                if dept_cred.password:
                    return JsonResponse({'status': 'set', 'email': dept_cred.email})
                return JsonResponse({'status': 'not_set', 'email': dept_cred.email})
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"check_password_set: Department not registered, dept_id={dept_id}")
                # Check admin_portal_department
                with connection.cursor() as cursor:
                    cursor.execute(
                        "SELECT department_id, department_name, email FROM admin_portal_department WHERE department_id = %s",
                        [dept_id]
                    )
                    result = cursor.fetchone()
                if result:
                    # Automatically register the department
                    logger.debug(f"check_password_set: Auto-registering dept_id={dept_id}")
                    dept_cred = DepartmentCredentials.objects.create(
                        department_id=result[0],
                        department_name=result[1],
                        email=result[2]
                        # No password set; will use OTP flow
                    )
                    return JsonResponse({'status': 'not_set', 'email': dept_cred.email})
                logger.warning(f"check_password_set: Department ID does not exist, dept_id={dept_id}")
                return JsonResponse({'status': 'invalid', 'message': 'Department ID does not exist'}, status=400)
        except json.JSONDecodeError:
            logger.error("check_password_set: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"check_password_set: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .utils import generate_otp, send_otp_email
from .models import DepartmentCredentials, DepartmentDegree, DepartmentStudent
import json
import bcrypt
import logging
import pandas as pd
from django.core.files.storage import FileSystemStorage
import os
from django.conf import settings
import io
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .utils import generate_otp, send_otp_email
from .models import DepartmentCredentials, DepartmentDegree, DepartmentStudent
import json
import bcrypt
import logging
import pandas as pd
from django.core.files.storage import FileSystemStorage
import os
from django.conf import settings
import io

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def add_degree(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            degree_name = data.get('degree_name')
            duration_years = data.get('duration_years')
            if not dept_id or not degree_name or not duration_years:
                logger.error("add_degree: Missing department_id, degree_name, or duration_years")
                return JsonResponse({'status': 'error', 'message': 'Department ID, Degree Name, and Duration Years are required'}, status=400)
            
            logger.debug(f"add_degree: Adding degree for dept_id={dept_id}, degree_name={degree_name}, duration_years={duration_years}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"add_degree: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            degree = DepartmentDegree.objects.create(
                department_id=department,
                degree_name=degree_name,
                duration_years=duration_years
            )
            return JsonResponse({'status': 'success', 'message': 'Degree added successfully', 'degree_id': degree.id})
        except json.JSONDecodeError:
            logger.error("add_degree: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"add_degree: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)



    
@csrf_exempt
def add_student(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            required_fields = ['department_id', 'degree_id', 'regno', 'name', 'email', 'phone', 'department_name', 'degree_name', 'start_year', 'end_year', 'blood_group']
            if not all(data.get(field) for field in required_fields):
                logger.error("add_student: Missing required fields")
                return JsonResponse({'status': 'error', 'message': 'All fields are required'}, status=400)
            
            logger.debug(f"add_student: Adding student for dept_id={data['department_id']}, degree_id={data['degree_id']}")
            try:
                department = DepartmentCredentials.objects.get(department_id=data['department_id'])
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"add_student: Department not found, dept_id={data['department_id']}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=data['degree_id'])
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"add_student: Degree not found, degree_id={data['degree_id']}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            # Check for duplicates based on email and regno
            if DepartmentStudent.objects.filter(email=data['email']).exists():
                logger.warning(f"add_student: Duplicate email found: {data['email']}")
                return JsonResponse({'status': 'error', 'message': f"Student with email {data['email']} already exists"}, status=400)
            
            if DepartmentStudent.objects.filter(regno=data['regno']).exists():
                logger.warning(f"add_student: Duplicate registration number found: {data['regno']}")
                return JsonResponse({'status': 'error', 'message': f"Student with registration number {data['regno']} already exists"}, status=400)
            
            student = DepartmentStudent.objects.create(
                department_id=department,
                degree_id=degree,
                regno=data['regno'],
                name=data['name'],
                email=data['email'],
                phone=data['phone'],
                department_name=data['department_name'],
                degree_name=data['degree_name'],
                start_year=data['start_year'],
                end_year=data['end_year'],
                blood_group=data['blood_group']
            )
            return JsonResponse({'status': 'success', 'message': 'Student added successfully', 'student_id': student.id})
        except json.JSONDecodeError:
            logger.error("add_student: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"add_student: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def get_students(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            degree_id = data.get('degree_id')
            if not dept_id or not degree_id:
                logger.error("get_students: Missing department_id or degree_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID and Degree ID are required'}, status=400)
            
            logger.debug(f"get_students: Fetching students for dept_id={dept_id}, degree_id={degree_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_students: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"get_students: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            students = DepartmentStudent.objects.filter(department_id=department, degree_id=degree).values(
                'id', 'regno', 'name', 'email', 'phone', 'department_name', 'degree_name', 'start_year', 'end_year', 'blood_group'
            )
            return JsonResponse({'status': 'success', 'students': list(students)})
        except json.JSONDecodeError:
            logger.error("get_students: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"get_students: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def update_student(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            student_id = data.get('student_id')
            if not student_id:
                logger.error("update_student: Missing student_id")
                return JsonResponse({'status': 'error', 'message': 'Student ID is required'}, status=400)
            
            logger.debug(f"update_student: Updating student_id={student_id}")
            student = DepartmentStudent.objects.get(id=student_id)
            
            # Check for duplicates in email and regno, excluding the current student
            if 'email' in data and data['email'] != student.email:
                if DepartmentStudent.objects.filter(email=data['email']).exists():
                    logger.warning(f"update_student: Duplicate email found: {data['email']}")
                    return JsonResponse({'status': 'error', 'message': f"Student with email {data['email']} already exists"}, status=400)
            
            if 'regno' in data and data['regno'] != student.regno:
                if DepartmentStudent.objects.filter(regno=data['regno']).exists():
                    logger.warning(f"update_student: Duplicate registration number found: {data['regno']}")
                    return JsonResponse({'status': 'error', 'message': f"Student with registration number {data['regno']} already exists"}, status=400)
            
            for field in ['regno', 'name', 'email', 'phone', 'start_year', 'end_year', 'blood_group']:
                if field in data:
                    setattr(student, field, data[field])
            student.save()
            return JsonResponse({'status': 'success', 'message': 'Student updated successfully'})
        except json.JSONDecodeError:
            logger.error("update_student: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except DepartmentStudent.DoesNotExist:
            logger.warning(f"update_student: Student not found, student_id={student_id}")
            return JsonResponse({'status': 'error', 'message': 'Student not found'}, status=404)
        except Exception as e:
            logger.error(f"update_student: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def delete_student(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            student_id = data.get('student_id')
            if not student_id:
                logger.error("delete_student: Missing student_id")
                return JsonResponse({'status': 'error', 'message': 'Student ID is required'}, status=400)
            
            logger.debug(f"delete_student: Deleting student_id={student_id}")
            student = DepartmentStudent.objects.get(id=student_id)
            student.delete()
            return JsonResponse({'status': 'success', 'message': 'Student deleted successfully'})
        except json.JSONDecodeError:
            logger.error("delete_student: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except DepartmentStudent.DoesNotExist:
            logger.warning(f"delete_student: Student not found, student_id={student_id}")
            return JsonResponse({'status': 'error', 'message': 'Student not found'}, status=404)
        except Exception as e:
            logger.error(f"delete_student: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def upload_students_excel(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            if 'file' not in request.FILES:
                logger.error("upload_students_excel: No file provided")
                return JsonResponse({'status': 'error', 'message': 'No file provided'}, status=400)
            
            file = request.FILES['file']
            dept_id = request.POST.get('department_id')
            degree_id = request.POST.get('degree_id')
            if not dept_id or not degree_id:
                logger.error("upload_students_excel: Missing department_id or degree_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID and Degree ID are required'}, status=400)
            
            logger.debug(f"upload_students_excel: Processing file for dept_id={dept_id}, degree_id={degree_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"upload_students_excel: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"upload_students_excel: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            fs = FileSystemStorage()
            filename = fs.save(file.name, file)
            file_path = fs.path(filename)
            
            df = pd.read_excel(file_path)
            required_columns = ['regno', 'name', 'email', 'phone', 'department_name', 'degree_name', 'start_year', 'end_year', 'blood_group']
            missing_columns = [col for col in required_columns if col not in df.columns]
            if missing_columns:
                logger.error(f"upload_students_excel: Missing required columns in Excel: {missing_columns}")
                fs.delete(filename)
                return JsonResponse({
                    'status': 'error',
                    'message': f"Missing required columns in Excel: {', '.join(missing_columns)}"
                }, status=400)
            
            # Validate degree_name in Excel matches the selected degree
            excel_degree_name = df['degree_name'].iloc[0] if not df['degree_name'].empty else None
            if excel_degree_name != degree.degree_name:
                logger.error(f"upload_students_excel: Degree mismatch - Excel: {excel_degree_name}, Selected: {degree.degree_name}")
                fs.delete(filename)
                return JsonResponse({
                    'status': 'error',
                    'message': f"Degree mismatch: This is {degree.degree_name} degree. Only {degree.degree_name} students can be uploaded."
                }, status=400)
            
            # Check for duplicates
            duplicates = []
            for index, row in df.iterrows():
                if DepartmentStudent.objects.filter(email=row['email']).exists():
                    duplicates.append(f"Email {row['email']} at row {index + 2}")
                if DepartmentStudent.objects.filter(regno=row['regno']).exists():
                    duplicates.append(f"Registration number {row['regno']} at row {index + 2}")
            
            if duplicates:
                logger.warning(f"upload_students_excel: Duplicate entries found: {duplicates}")
                fs.delete(filename)
                return JsonResponse({
                    'status': 'error',
                    'message': f"Duplicate entries found: {', '.join(duplicates)}"
                }, status=400)
            
            for _, row in df.iterrows():
                DepartmentStudent.objects.create(
                    department_id=department,
                    degree_id=degree,
                    regno=row['regno'],
                    name=row['name'],
                    email=row['email'],
                    phone=row['phone'],
                    department_name=row['department_name'],
                    degree_name=row['degree_name'],
                    start_year=row['start_year'],
                    end_year=row['end_year'],
                    blood_group=row['blood_group']
                )
            
            fs.delete(filename)
            return JsonResponse({'status': 'success', 'message': 'Students uploaded successfully'})
        except Exception as e:
            logger.error(f"upload_students_excel: Unexpected error: {str(e)}")
            fs.delete(filename) if 'filename' in locals() else None
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def download_students_excel(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            degree_id = data.get('degree_id')
            if not dept_id or not degree_id:
                logger.error("download_students_excel: Missing department_id or degree_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID and Degree ID are required'}, status=400)
            
            logger.debug(f"download_students_excel: Generating Excel for dept_id={dept_id}, degree_id={degree_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"download_students_excel: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"download_students_excel: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            students = DepartmentStudent.objects.filter(department_id=department, degree_id=degree).values(
                'regno', 'name', 'email', 'phone', 'department_name', 'degree_name', 'start_year', 'end_year', 'blood_group'
            )
            df = pd.DataFrame(list(students))
            output = io.BytesIO()
            df.to_excel(output, index=False)
            output.seek(0)
            
            response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            response['Content-Disposition'] = 'attachment; filename=students.xlsx'
            response.write(output.read())
            return response
        except Exception as e:
            logger.error(f"download_students_excel: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph
from reportlab.lib.styles import getSampleStyleSheet
import io

@csrf_exempt
def download_students_pdf(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            degree_id = data.get('degree_id')
            if not dept_id or not degree_id:
                logger.error("download_students_pdf: Missing department_id or degree_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID and Degree ID are required'}, status=400)
            
            logger.debug(f"download_students_pdf: Generating PDF for dept_id={dept_id}, degree_id={degree_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"download_students_pdf: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"download_students_pdf: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            students = DepartmentStudent.objects.filter(department_id=department, degree_id=degree).values(
                'regno', 'name', 'email', 'phone', 'department_name', 'degree_name', 'start_year', 'end_year', 'blood_group'
            )
            if not students:
                return JsonResponse({'status': 'error', 'message': 'No students found for the selected department and degree'}, status=404)
            
            # Create a PDF buffer
            buffer = io.BytesIO()
            doc = SimpleDocTemplate(buffer, pagesize=A4)
            elements = []
            
            # Styles
            styles = getSampleStyleSheet()
            title = Paragraph(f"Student List<br/>Department: {department.department_name}<br/>Degree: {degree.degree_name}", styles['Heading1'])
            elements.append(title)
            elements.append(Paragraph("<br/>", styles['Normal']))
            
            # Table data
            table_data = [['Reg No', 'Name', 'Email', 'Phone', 'Start Year', 'End Year', 'Blood Group']]
            for student in students:
                table_data.append([
                    str(student['regno']),
                    str(student['name']),
                    str(student['email']),
                    str(student['phone']),
                    str(student['start_year']),
                    str(student['end_year']),
                    str(student['blood_group']),
                ])
            
            # Create table
            table = Table(table_data)
            table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 14),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 12),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ]))
            elements.append(table)
            
            # Build PDF
            doc.build(elements)
            pdf = buffer.getvalue()
            buffer.close()
            
            # Return the PDF as a response
            response = HttpResponse(content_type='application/pdf')
            response['Content-Disposition'] = 'attachment; filename="students.pdf"'
            response.write(pdf)
            return response
        
        except Exception as e:
            logger.error(f"download_students_pdf: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)


# Partial updated functions in backend (views.py)
# Add this new view for authentication check
# Place it anywhere in views.py, preferably after imports

@csrf_exempt
def check_auth(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'GET':
        dept_id = request.session.get('department_id')
        if dept_id:
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
                return JsonResponse({'status': 'authenticated'})
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"check_auth: Department not registered, dept_id={dept_id}")
                return JsonResponse({'status': 'unauthenticated'}, status=401)
        else:
            return JsonResponse({'status': 'unauthenticated'}, status=401)
    return HttpResponse(status=405)

# Update the logout view to ensure proper session flush and response
@csrf_exempt
def logout(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            request.session.flush()
            logger.debug("logout: Session cleared")
            return JsonResponse({'status': 'success', 'message': 'Logged out successfully'})
        except Exception as e:
            logger.error(f"logout: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

# No other changes to existing views. Ensure to add the new URL pattern in urls.py:
# path('api/check-auth/', views.check_auth, name='check_auth'),



from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import DepartmentCredentials, Newsletter, NewsletterImage
from .serializers import NewsletterSerializer
import logging
import cloudinary.uploader
from rest_framework.exceptions import NotFound
from django.db import transaction
from django.core.cache import cache
import hashlib
import time

logger = logging.getLogger(__name__)

class NewsletterViewSet(viewsets.ModelViewSet):
    serializer_class = NewsletterSerializer

    def get_queryset(self):
        dept_id = self.request.query_params.get('department_id') or self.request.data.get('department_id') or self.request.session.get('department_id')
        logger.debug(f"NewsletterViewSet.get_queryset: dept_id={dept_id}")

        if not dept_id:
            logger.error("NewsletterViewSet.get_queryset: No department_id provided")
            raise NotFound({'status': 'error', 'message': 'Department ID is required'})

        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
            return Newsletter.objects.filter(department_id__department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"NewsletterViewSet.get_queryset: Department not registered: dept_id={dept_id}")
            raise NotFound({'status': 'error', 'message': 'Department not registered'})

    def create(self, request, *args, **kwargs):
        logger.debug(f"NewsletterViewSet.create: Received data: {request.data}")
        dept_id = request.data.get('department_id') or request.session.get('department_id')
        request_id = request.data.get('request_id', '')
        logger.debug(f"NewsletterViewSet.create: dept_id={dept_id}, session_key={request.session.session_key}, request_id={request_id}")

        if not request.session.session_key:
            request.session.create()
            logger.debug(f"NewsletterViewSet.create: Created new session, session_key={request.session.session_key}")

        if not dept_id:
            logger.error(f"NewsletterViewSet.create: No department_id provided in request or session")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        session_dept_id = request.session.get('department_id')
        if session_dept_id != dept_id:
            logger.warning(f"NewsletterViewSet.create: Session mismatch, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_403_FORBIDDEN)

        # Generate cache key based on content
        data_str = f"{dept_id}_{request.data.get('title', '')}_{request.data.get('subtitle', '')}_{request.data.get('description', '')}"
        request_key = f"newsletter_create_{hashlib.md5(data_str.encode()).hexdigest()}"
        logger.debug(f"NewsletterViewSet.create: Generated cache key: {request_key}")

        if cache.get(request_key):
            logger.warning(f"NewsletterViewSet.create: Duplicate request detected for key={request_key}, request_id={request_id}")
            response = Response(
                {'status': 'error', 'message': 'Duplicate request detected. Please wait before trying again.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
            response['X-Prior-Success'] = 'true'  # Indicate a prior successful submission
            return response

        try:
            with transaction.atomic():
                DepartmentCredentials.objects.get(department_id=dept_id)
                serializer = self.get_serializer(data=request.data, context={'request': request})
                if serializer.is_valid():
                    newsletter = serializer.save()
                    failed_images = []
                    uploaded_images = request.FILES.getlist('uploaded_images[]')
                    if uploaded_images:
                        for image in uploaded_images:
                            logger.debug(f"NewsletterViewSet.create: Processing image {image.name}, size={image.size} bytes")
                            if image.size == 0:
                                logger.warning(f"NewsletterViewSet.create: Empty file detected: {image.name}")
                                failed_images.append(image.name)
                                continue
                            try:
                                # Save locally instead of Cloudinary
                                base_name, ext = os.path.splitext(image.name)
                                ext = ext.lower()
                                filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                                if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                                    sanitized_filename = f"{filename}{ext}"
                                else:
                                    failed_images.append(f"{image.name}: Unsupported image format")
                                    continue
                                file_name = default_storage.save(f'newsletters/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                                image_url = default_storage.url(file_name)
                                # Verify URL format
                                if not image_url.startswith(settings.MEDIA_URL):
                                    logger.error(f"NewsletterViewSet.create: Invalid local URL for {image.name}: {image_url}")
                                    failed_images.append(f"{image.name}: Invalid local URL")
                                    continue
                                NewsletterImage.objects.create(
                                    newsletter=newsletter,
                                    image=file_name
                                )
                                logger.debug(f"NewsletterViewSet.create: Saved image {sanitized_filename} locally: {image_url}")
                            except Exception as e:
                                logger.error(f"NewsletterViewSet.create: Failed to upload image {image.name}: {str(e)}")
                                failed_images.append(image.name)
                    cache.set(request_key, True, 120)
                    logger.info(f"NewsletterViewSet.create: Newsletter created successfully by dept_id={dept_id}, newsletter_id={newsletter.id}")
                    response_data = {
                        "message": "Newsletter created successfully!",
                        "data": serializer.data
                    }
                    if failed_images:
                        response_data["warning"] = f"Some images failed to upload: {', '.join(failed_images)}"
                    response = Response(response_data, status=status.HTTP_201_CREATED)
                    response['X-Prior-Success'] = 'true'  # Indicate successful submission
                    return response
                logger.error(f"NewsletterViewSet.create: Validation failed: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"NewsletterViewSet.create: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"NewsletterViewSet.create: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        dept_id = request.data.get('department_id') or request.session.get('department_id')
        logger.debug(f"NewsletterViewSet.update: Updating newsletter_id={instance.id}, dept_id={dept_id}")

        if not dept_id:
            logger.error("NewsletterViewSet.update: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        session_dept_id = request.session.get('department_id')
        if not session_dept_id or session_dept_id != dept_id:
            logger.warning(f"NewsletterViewSet.update: Session mismatch or no session data, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            with transaction.atomic():
                DepartmentCredentials.objects.get(department_id=dept_id)
                images_to_delete = request.data.get('images_to_delete[]', [])
                if isinstance(images_to_delete, str):
                    images_to_delete = [images_to_delete]
                serializer = self.get_serializer(instance, data=request.data, partial=partial, context={'request': request})
                if serializer.is_valid():
                    newsletter = serializer.save()
                    for img_id in images_to_delete:
                        try:
                            img = NewsletterImage.objects.get(id=img_id, newsletter=newsletter)
                            # Delete from local storage
                            image_url = img.image.url
                            if image_url.startswith(settings.MEDIA_URL):
                                relative_path = image_url[len(settings.MEDIA_URL):]
                                default_storage.delete(relative_path)
                                logger.debug(f"NewsletterViewSet.update: Deleted image {img_id} from local storage")
                            # Old Cloudinary images cannot be deleted locally
                            img.delete()
                        except Exception as e:
                            logger.error(f"NewsletterViewSet.update: Failed to delete image {img_id}: {str(e)}")
                    uploaded_images = request.FILES.getlist('uploaded_images[]')
                    for image in uploaded_images:
                        if image.size == 0:
                            logger.warning(f"NewsletterViewSet.update: Empty file detected: {image.name}")
                            continue
                        try:
                            # Save locally instead of Cloudinary
                            base_name, ext = os.path.splitext(image.name)
                            ext = ext.lower()
                            filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                            if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                                sanitized_filename = f"{filename}{ext}"
                            else:
                                continue
                            file_name = default_storage.save(f'newsletters/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                            image_url = default_storage.url(file_name)
                            if not image_url.startswith(settings.MEDIA_URL):
                                logger.error(f"NewsletterViewSet.update: Invalid local URL for {image.name}: {image_url}")
                                continue
                            # Check if image already exists to prevent duplicates
                            if NewsletterImage.objects.filter(newsletter=newsletter, image__icontains=sanitized_filename).exists():
                                logger.warning(f"NewsletterViewSet.update: Image {sanitized_filename} already exists for newsletter {newsletter.id}, skipping")
                                continue
                            NewsletterImage.objects.create(
                                newsletter=newsletter,
                                image=file_name
                            )
                            logger.debug(f"NewsletterViewSet.update: Saved image {sanitized_filename} locally: {image_url}")
                        except Exception as e:
                            logger.error(f"NewsletterViewSet.update: Failed to upload image {image.name}: {str(e)}")
                    logger.info(f"NewsletterViewSet.update: Newsletter {newsletter.id} updated successfully by dept_id={dept_id}")
                    return Response({
                        "message": "Newsletter updated successfully!",
                        "data": serializer.data
                    }, status=status.HTTP_200_OK)
                logger.error(f"NewsletterViewSet.update: Validation failed: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"NewsletterViewSet.update: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"NewsletterViewSet.update: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        dept_id = request.query_params.get('department_id') or request.data.get('department_id') or request.session.get('department_id')
        logger.debug(f"NewsletterViewSet.destroy: Attempting to delete newsletter_id={instance.id}, dept_id={dept_id}")

        if not dept_id:
            logger.error("NewsletterViewSet.destroy: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        session_dept_id = request.session.get('department_id')
        if not session_dept_id or session_dept_id != dept_id:
            logger.warning(f"NewsletterViewSet.destroy: Session mismatch or no session data, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            with transaction.atomic():
                DepartmentCredentials.objects.get(department_id=dept_id)
                # Delete associated images from local storage
                for img in instance.images.all():
                    try:
                        # Delete from local storage
                        image_url = img.image.url
                        if image_url.startswith(settings.MEDIA_URL):
                            relative_path = image_url[len(settings.MEDIA_URL):]
                            default_storage.delete(relative_path)
                            logger.debug(f"NewsletterViewSet.destroy: Deleted image {img.id} from local storage")
                        # Old Cloudinary images cannot be deleted locally
                        img.delete()
                    except Exception as e:
                        logger.error(f"NewsletterViewSet.destroy: Failed to delete image {img.id}: {str(e)}")
                        # Continue to allow deletion of other images and the newsletter
                        continue
                # Delete the newsletter
                instance.delete()
                logger.info(f"NewsletterViewSet.destroy: Newsletter {instance.id} deleted successfully by dept_id={dept_id}")
                return Response({"message": "Newsletter deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"NewsletterViewSet.destroy: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"NewsletterViewSet.destroy: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['delete'], url_path='delete-all')
    def delete_all(self, request):
        dept_id = request.query_params.get('department_id') or request.session.get('department_id')
        logger.debug(f"NewsletterViewSet.delete_all: Attempting delete_all for dept_id={dept_id}")

        if not dept_id:
            logger.error("NewsletterViewSet.delete_all: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        session_dept_id = request.session.get('department_id')
        if not session_dept_id or session_dept_id != dept_id:
            logger.warning(f"NewsletterViewSet.delete_all: Session mismatch or no session data, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            with transaction.atomic():
                department = DepartmentCredentials.objects.get(department_id=dept_id)
                newsletters = Newsletter.objects.filter(department_id=department)
                for newsletter in newsletters:
                    for img in newsletter.images.all():
                        try:
                            # Delete from local storage
                            image_url = img.image.url
                            if image_url.startswith(settings.MEDIA_URL):
                                relative_path = image_url[len(settings.MEDIA_URL):]
                                default_storage.delete(relative_path)
                                logger.debug(f"NewsletterViewSet.delete_all: Deleted image {img.id} from local storage")
                            # Old Cloudinary images cannot be deleted locally
                            img.delete()
                        except Exception as e:
                            logger.error(f"NewsletterViewSet.delete_all: Failed to delete image {img.id}: {str(e)}")
                            continue
                    newsletter.delete()
                logger.info(f"NewsletterViewSet.delete_all: All newsletters deleted successfully by dept_id={dept_id}")
                return Response({"message": "All newsletters deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"NewsletterViewSet.delete_all: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"NewsletterViewSet.delete_all: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


logger = logging.getLogger(__name__)
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import DepartmentCredentials, DepartmentSuccessStory, DepartmentSuccessStoryImage
from .serializers import DepartmentSuccessStorySerializer
import logging
import cloudinary.uploader
from rest_framework.exceptions import NotFound
from django.db import transaction
from django.utils import timezone
from django.core.cache import cache
import hashlib
import re
import os

logger = logging.getLogger(__name__)

from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import DepartmentCredentials, DepartmentSuccessStory, DepartmentSuccessStoryImage
from .serializers import DepartmentSuccessStorySerializer
import logging
import cloudinary.uploader
from rest_framework.exceptions import NotFound
from django.db import transaction
from django.utils import timezone
from django.core.cache import cache
import hashlib
import re
import os
from cloudinary.exceptions import Error as CloudinaryError

logger = logging.getLogger(__name__)

from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import DepartmentCredentials, DepartmentSuccessStory, DepartmentSuccessStoryImage
from .serializers import DepartmentSuccessStorySerializer
import logging
import cloudinary.uploader
from rest_framework.exceptions import NotFound
from django.db import transaction
from django.utils import timezone
from django.core.cache import cache
import hashlib
import re
import os
from cloudinary.exceptions import Error as CloudinaryError
# from department_backend.settings import CLOUDINARY_STORAGE  # Import CLOUDINARY_STORAGE
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from django.conf import settings

logger = logging.getLogger(__name__)

class DepartmentSuccessStoryViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSuccessStorySerializer

    def get_queryset(self):
        dept_id = self.request.query_params.get('department_id') or self.request.session.get('department_id')
        logger.debug(f"DepartmentSuccessStoryViewSet.get_queryset: dept_id={dept_id}")

        if not dept_id:
            logger.error("DepartmentSuccessStoryViewSet.get_queryset: No department_id provided")
            raise NotFound({'status': 'error', 'message': 'Department ID is required'})

        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
            DepartmentSuccessStory.objects.filter(expires_at__lte=timezone.now()).delete()
            return DepartmentSuccessStory.objects.filter(department_id__department_id=dept_id).prefetch_related('images')
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"DepartmentSuccessStoryViewSet.get_queryset: Department not registered: dept_id={dept_id}")
            raise NotFound({'status': 'error', 'message': 'Department not registered'})

    def create(self, request, *args, **kwargs):
        logger.debug(f"DepartmentSuccessStoryViewSet.create: Received data: {request.data}")
        dept_id = request.data.get('department_id') or request.session.get('department_id')
        request_id = request.data.get('request_id', '')

        if not dept_id:
            logger.error("DepartmentSuccessStoryViewSet.create: No department_id provided in request or session")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Verify department exists
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"DepartmentSuccessStoryViewSet.create: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)

        # If session exists, ensure it matches
        session_dept_id = request.session.get('department_id')
        if session_dept_id and session_dept_id != dept_id:
            logger.warning(f"DepartmentSuccessStoryViewSet.create: Session mismatch, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        # Set department_id in session if not already set
        if not session_dept_id:
            request.session['department_id'] = dept_id
            request.session.modified = True
            logger.debug(f"DepartmentSuccessStoryViewSet.create: Set department_id in session: {dept_id}")

        # Generate cache key including request_id to prevent false duplicates
        data_str = f"{dept_id}_{request.data.get('title', '')}_{request.data.get('description', '')}_{request_id}"
        request_key = f"success_story_create_{hashlib.md5(data_str.encode()).hexdigest()}"
        logger.debug(f"DepartmentSuccessStoryViewSet.create: Generated cache key: {request_key}")

        if cache.get(request_key):
            logger.warning(f"DepartmentSuccessStoryViewSet.create: Duplicate request detected for key={request_key}, request_id={request_id}")
            response = Response(
                {'status': 'error', 'message': 'Duplicate request detected. Please wait before trying again.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
            response['X-Prior-Success'] = 'true'
            return response

        try:
            with transaction.atomic():
                serializer = self.get_serializer(data=request.data, context={'request': request})
                if serializer.is_valid():
                    success_story = serializer.save(department_id=department)
                    failed_images = []
                    uploaded_images = request.FILES.getlist('uploaded_images[]')
                    for image in uploaded_images:
                        logger.debug(f"DepartmentSuccessStoryViewSet.create: Processing image {image.name}, size={image.size} bytes")
                        if image.size == 0:
                            logger.warning(f"DepartmentSuccessStoryViewSet.create: Empty file detected: {image.name}")
                            failed_images.append(f"{image.name}: Empty file")
                            continue
                        try:
                            # Improved filename sanitization to preserve original format
                            base_name, ext = os.path.splitext(image.name)
                            ext = ext.lower()
                            filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                            if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                                sanitized_filename = f"{filename}{ext}"
                            else:
                                failed_images.append(f"{image.name}: Unsupported image format")
                                continue
                            # Save locally instead of Cloudinary
                            file_name = default_storage.save(f'success_stories/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                            image_url = default_storage.url(file_name)
                            # Verify URL format
                            if not image_url.startswith(settings.MEDIA_URL):
                                logger.error(f"DepartmentSuccessStoryViewSet.create: Invalid local URL for {image.name}: {image_url}")
                                failed_images.append(f"{image.name}: Invalid local URL")
                                continue
                            DepartmentSuccessStoryImage.objects.create(
                                success_story=success_story,
                                image=file_name
                            )
                            logger.debug(f"DepartmentSuccessStoryViewSet.create: Saved image {sanitized_filename} locally: {image_url}")
                        except Exception as e:
                            logger.error(f"DepartmentSuccessStoryViewSet.create: Unexpected error saving {image.name}: {str(e)}")
                            failed_images.append(f"{image.name}: {str(e)}")
                    cache.set(request_key, True, 120)
                    logger.info(f"DepartmentSuccessStoryViewSet.create: Success story created successfully by dept_id={dept_id}, success_story_id={success_story.id}")
                    response_data = {
                        "message": "Success story created successfully!",
                        "data": serializer.data
                    }
                    if failed_images:
                        response_data["warning"] = f"Some images failed to upload: {', '.join(failed_images)}"
                        response_data["failed_images"] = failed_images
                    response = Response(response_data, status=status.HTTP_201_CREATED)
                    response['X-Prior-Success'] = 'true'
                    return response
                logger.error(f"DepartmentSuccessStoryViewSet.create: Validation failed: {serializer.errors}")
                return Response({'non_field_errors': ['Authentication required. Please log in again.']}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"DepartmentSuccessStoryViewSet.create: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', True)
        instance = self.get_object()
        dept_id = request.data.get('department_id') or request.session.get('department_id')
        logger.debug(f"DepartmentSuccessStoryViewSet.update: Updating success_story_id={instance.id}, dept_id={dept_id}")

        if not dept_id:
            logger.error("DepartmentSuccessStoryViewSet.update: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"DepartmentSuccessStoryViewSet.update: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)

        session_dept_id = request.session.get('department_id')
        if session_dept_id and session_dept_id != dept_id:
            logger.warning(f"DepartmentSuccessStoryViewSet.update: Session mismatch, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not session_dept_id:
            request.session['department_id'] = dept_id
            request.session.modified = True
            logger.debug(f"DepartmentSuccessStoryViewSet.update: Set department_id in session: {dept_id}")

        try:
            with transaction.atomic():
                serializer = self.get_serializer(instance, data=request.data, partial=partial, context={'request': request})
                if serializer.is_valid():
                    success_story = serializer.save()
                    images_to_delete = request.data.get('images_to_delete[]', [])
                    if isinstance(images_to_delete, str):
                        images_to_delete = [images_to_delete]
                    for img_id in images_to_delete:
                        try:
                            img = DepartmentSuccessStoryImage.objects.get(id=img_id, success_story=success_story)
                            # Delete from local storage
                            image_url = img.image.url
                            if image_url.startswith(settings.MEDIA_URL):
                                relative_path = image_url[len(settings.MEDIA_URL):]
                                default_storage.delete(relative_path)
                                logger.debug(f"DepartmentSuccessStoryViewSet.update: Deleted image {img_id} from local storage")
                            # Old Cloudinary images cannot be deleted locally
                            img.delete()
                        except Exception as e:
                            logger.error(f"DepartmentSuccessStoryViewSet.update: Failed to delete image {img_id}: {str(e)}")
                    uploaded_images = request.FILES.getlist('uploaded_images[]')
                    failed_images = []
                    for image in uploaded_images:
                        if image.size == 0:
                            logger.warning(f"DepartmentSuccessStoryViewSet.update: Empty file detected: {image.name}")
                            failed_images.append(f"{image.name}: Empty file")
                            continue
                        try:
                            # Improved filename sanitization to preserve original format
                            base_name, ext = os.path.splitext(image.name)
                            ext = ext.lower()
                            filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                            if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                                sanitized_filename = f"{filename}{ext}"
                            else:
                                failed_images.append(f"{image.name}: Unsupported image format")
                                continue
                            # Save locally instead of Cloudinary
                            file_name = default_storage.save(f'success_stories/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                            image_url = default_storage.url(file_name)
                            if not image_url.startswith(settings.MEDIA_URL):
                                logger.error(f"DepartmentSuccessStoryViewSet.update: Invalid local URL for {image.name}: {image_url}")
                                failed_images.append(f"{image.name}: Invalid local URL")
                                continue
                            DepartmentSuccessStoryImage.objects.create(
                                success_story=success_story,
                                image=file_name
                            )
                            logger.debug(f"DepartmentSuccessStoryViewSet.update: Saved image {sanitized_filename} locally: {image_url}")
                        except Exception as e:
                            logger.error(f"DepartmentSuccessStoryViewSet.update: Unexpected error saving {image.name}: {str(e)}")
                            failed_images.append(f"{image.name}: {str(e)}")
                    logger.info(f"DepartmentSuccessStoryViewSet.update: Success story {success_story.id} updated successfully by dept_id={dept_id}")
                    response_data = {
                        "message": "Success story updated successfully!",
                        "data": serializer.data
                    }
                    if failed_images:
                        response_data["warning"] = f"Some images failed to upload: {', '.join(failed_images)}"
                        response_data["failed_images"] = failed_images
                    return Response(response_data, status=status.HTTP_200_OK)
                logger.error(f"DepartmentSuccessStoryViewSet.update: Validation failed: {serializer.errors}")
                return Response({'non_field_errors': ['Authentication required. Please log in again.']}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"DepartmentSuccessStoryViewSet.update: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        dept_id = request.query_params.get('department_id') or request.session.get('department_id')
        logger.debug(f"DepartmentSuccessStoryViewSet.destroy: Attempting to delete success_story_id={instance.id}, dept_id={dept_id}")

        if not dept_id:
            logger.error("DepartmentSuccessStoryViewSet.destroy: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"DepartmentSuccessStoryViewSet.destroy: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)

        session_dept_id = request.session.get('department_id')
        if session_dept_id and session_dept_id != dept_id:
            logger.warning(f"DepartmentSuccessStoryViewSet.destroy: Session mismatch, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not session_dept_id:
            request.session['department_id'] = dept_id
            request.session.modified = True
            logger.debug(f"DepartmentSuccessStoryViewSet.destroy: Set department_id in session: {dept_id}")

        try:
            with transaction.atomic():
                for img in instance.images.all():
                    try:
                        # Delete from local storage
                        image_url = img.image.url
                        if image_url.startswith(settings.MEDIA_URL):
                            relative_path = image_url[len(settings.MEDIA_URL):]
                            default_storage.delete(relative_path)
                            logger.debug(f"DepartmentSuccessStoryViewSet.destroy: Deleted image {img.id} from local storage: {relative_path}")
                        else:
                            # Fallback for old Cloudinary images
                            parts = image_url.split('/')
                            upload_index = parts.index('upload') + 1
                            if parts[upload_index].startswith('v'):
                                upload_index += 1
                            public_id = '/'.join(parts[upload_index:]).rsplit('.', 1)[0]
                            cloudinary.uploader.destroy(public_id, resource_type='image')
                            logger.debug(f"DepartmentSuccessStoryViewSet.destroy: Deleted image {img.id} from Cloudinary: {public_id}")
                        img.delete()
                    except Exception as e:
                        logger.error(f"DepartmentSuccessStoryViewSet.destroy: Unexpected error deleting image {img.id}: {str(e)}")
                        continue
                instance.delete()
                logger.info(f"DepartmentSuccessStoryViewSet.destroy: Success story {instance.id} deleted successfully by dept_id={dept_id}")
                return Response({"message": "Success story deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            logger.error(f"DepartmentSuccessStoryViewSet.destroy: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['delete'], url_path='delete-all')
    def delete_all(self, request):
        dept_id = request.query_params.get('department_id') or request.session.get('department_id')
        logger.debug(f"DepartmentSuccessStoryViewSet.delete_all: Attempting delete_all for dept_id={dept_id}")

        if not dept_id:
            logger.error("DepartmentSuccessStoryViewSet.delete_all: No department_id provided")
            return Response({'status': 'error', 'message': 'Department ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"DepartmentSuccessStoryViewSet.delete_all: Department not registered: dept_id={dept_id}")
            return Response({'status': 'error', 'message': 'Department not registered'}, status=status.HTTP_404_NOT_FOUND)

        session_dept_id = request.session.get('department_id')
        if session_dept_id and session_dept_id != dept_id:
            logger.warning(f"DepartmentSuccessStoryViewSet.delete_all: Session mismatch, expected={dept_id}, got={session_dept_id}")
            return Response({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not session_dept_id:
            request.session['department_id'] = dept_id
            request.session.modified = True
            logger.debug(f"DepartmentSuccessStoryViewSet.delete_all: Set department_id in session: {dept_id}")

        try:
            with transaction.atomic():
                success_stories = DepartmentSuccessStory.objects.filter(department_id=department)
                for story in success_stories:
                    for img in story.images.all():
                        try:
                            # Delete from local storage
                            image_url = img.image.url
                            if image_url.startswith(settings.MEDIA_URL):
                                relative_path = image_url[len(settings.MEDIA_URL):]
                                default_storage.delete(relative_path)
                                logger.debug(f"DepartmentSuccessStoryViewSet.delete_all: Deleted image {img.id} from local storage: {relative_path}")
                            else:
                                # Fallback for old Cloudinary images
                                parts = image_url.split('/')
                                upload_index = parts.index('upload') + 1
                                if parts[upload_index].startswith('v'):
                                    upload_index += 1
                                public_id = '/'.join(parts[upload_index:]).rsplit('.', 1)[0]
                                cloudinary.uploader.destroy(public_id, resource_type='image')
                                logger.debug(f"DepartmentSuccessStoryViewSet.delete_all: Deleted image {img.id} from Cloudinary: {public_id}")
                            img.delete()
                        except Exception as e:
                            logger.error(f"DepartmentSuccessStoryViewSet.delete_all: Unexpected error deleting image {img.id}: {str(e)}")
                            continue
                    story.delete()
                logger.info(f"DepartmentSuccessStoryViewSet.delete_all: All success stories deleted successfully by dept_id={dept_id}")
                return Response({"message": "All success stories deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            logger.error(f"DepartmentSuccessStoryViewSet.delete_all: Unexpected error: {str(e)}")
            return Response({'status': 'error', 'message': 'Server error'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            


# department_portal/views.py
from django.http import JsonResponse, HttpResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote
from .serializers import DepartmentPollSerializer, DepartmentPollCreateSerializer, DepartmentVoteSerializer
import logging
from django.utils import timezone

logger = logging.getLogger(__name__)

# department_portal/views.py
from django.http import JsonResponse, HttpResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote
from .serializers import DepartmentPollSerializer, DepartmentPollCreateSerializer, DepartmentVoteSerializer
import logging

logger = logging.getLogger(__name__)

# Existing views assumed to exist

@api_view(['GET', 'POST'])
def poll_list_create(request):
    logger.debug(f"Received {request.method} request for /api/polls/ with data: {request.data}")
    if request.method == 'GET':
        dept_id = request.session.get('department_id')
        if not dept_id:
            logger.error("poll_list_create: No department_id in session")
            return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"poll_list_create: Department not registered: dept_id={dept_id}")
            return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
        
        active_polls = DepartmentPoll.objects.filter(department_id__department_id=dept_id, is_active=True)
        past_polls = DepartmentPoll.objects.filter(department_id__department_id=dept_id, is_active=False)
        active_serializer = DepartmentPollSerializer(active_polls, many=True)
        past_serializer = DepartmentPollSerializer(past_polls, many=True)
        logger.info(f"poll_list_create: Fetched {len(active_serializer.data)} active and {len(past_serializer.data)} past polls for dept_id={dept_id}")
        return Response({
            'active_polls': active_serializer.data,
            'past_polls': past_serializer.data
        }, status=status.HTTP_200_OK)
    
    elif request.method == 'POST':
        dept_id = request.session.get('department_id')
        if not dept_id:
            logger.error("poll_list_create: No department_id in session")
            return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
        
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.warning(f"poll_list_create: Department not registered: dept_id={dept_id}")
            return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = DepartmentPollCreateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            poll = serializer.save()
            logger.info(f"poll_list_create: Poll created successfully by dept_id={dept_id}, poll_id={poll.id}")
            return Response({
                "message": "Poll created successfully!",
                "data": DepartmentPollSerializer(poll).data
            }, status=status.HTTP_201_CREATED)
        logger.error(f"poll_list_create: Validation failed: {serializer.errors}")
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PUT'])
def update_poll(request, poll_id):
    logger.debug(f"Received PUT request for /api/polls/{poll_id}/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("update_poll: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"update_poll: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        poll = DepartmentPoll.objects.get(id=poll_id, department_id=department)
    except DepartmentPoll.DoesNotExist:
        logger.error(f"update_poll: Poll not found: poll_id={poll_id}, dept_id={dept_id}")
        return Response({"message": "Poll not found"}, status=status.HTTP_404_NOT_FOUND)
    
    serializer = DepartmentPollCreateSerializer(poll, data=request.data, context={'request': request}, partial=True)
    if serializer.is_valid():
        serializer.save()
        logger.info(f"update_poll: Poll {poll_id} updated successfully by dept_id={dept_id}")
        return Response({
            "message": "Poll updated successfully!",
            "data": serializer.data
        }, status=status.HTTP_200_OK)
    logger.error(f"update_poll: Validation failed: {serializer.errors}")
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
def vote_poll(request, poll_id):
    logger.debug(f"Received POST request for /api/polls/{poll_id}/vote/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("vote_poll: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"vote_poll: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        poll = DepartmentPoll.objects.get(id=poll_id, department_id=department)
    except DepartmentPoll.DoesNotExist:
        logger.error(f"vote_poll: Poll not found: poll_id={poll_id}, dept_id={dept_id}")
        return Response({"message": "Poll not found"}, status=status.HTTP_404_NOT_FOUND)
    
    serializer = DepartmentVoteSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save(department_id=department)
        logger.info(f"vote_poll: Vote recorded for poll {poll_id} by dept_id={dept_id}")
        return Response({"message": "Vote recorded successfully!"}, status=status.HTTP_201_CREATED)
    logger.error(f"vote_poll: Validation failed: {serializer.errors}")
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
def move_to_past(request, poll_id):
    logger.debug(f"Received POST request for /api/polls/{poll_id}/move-to-past/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("move_to_past: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"move_to_past: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        poll = DepartmentPoll.objects.get(id=poll_id, department_id=department)
    except DepartmentPoll.DoesNotExist:
        logger.error(f"move_to_past: Poll not found: poll_id={poll_id}, dept_id={dept_id}")
        return Response({"message": "Poll not found"}, status=status.HTTP_404_NOT_FOUND)
    
    poll.is_active = False
    poll.save()
    logger.info(f"move_to_past: Poll {poll_id} moved to past polls by dept_id={dept_id}")
    return Response({"message": "Poll moved to past polls!"}, status=status.HTTP_200_OK)

@api_view(['DELETE'])
def delete_poll(request, poll_id):
    logger.debug(f"Received DELETE request for /api/polls/{poll_id}/delete/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("delete_poll: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"delete_poll: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        poll = DepartmentPoll.objects.get(id=poll_id, department_id=department)
    except DepartmentPoll.DoesNotExist:
        logger.error(f"delete_poll: Poll not found: poll_id={poll_id}, dept_id={dept_id}")
        return Response({"message": "Poll not found"}, status=status.HTTP_404_NOT_FOUND)
    
    poll.delete()
    logger.info(f"delete_poll: Poll {poll_id} deleted successfully by dept_id={dept_id}")
    return Response({"message": "Poll deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)

@api_view(['DELETE'])
def delete_all_polls(request):
    logger.debug(f"Received DELETE request for /api/polls/delete-all/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("delete_all_polls: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"delete_all_polls: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    DepartmentPoll.objects.filter(department_id=department).delete()
    logger.info(f"delete_all_polls: All polls deleted successfully by dept_id={dept_id}")
    return Response({"message": "All polls deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)

@api_view(['GET'])
def get_department_votes(request):
    logger.debug(f"Received GET request for /api/department-votes/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("get_department_votes: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"get_department_votes: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    votes = DepartmentVote.objects.filter(department_id=department).values('poll_option__poll__id').distinct()
    vote_data = [{"poll_id": vote['poll_option__poll__id']} for vote in votes]
    logger.info(f"get_department_votes: Fetched {len(vote_data)} votes for dept_id={dept_id}")
    return Response(vote_data, status=status.HTTP_200_OK)

from django.http import JsonResponse, HttpResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote, AlumniFeedback
from .serializers import DepartmentPollSerializer, DepartmentPollCreateSerializer, DepartmentVoteSerializer, AlumniFeedbackSerializer
import logging

logger = logging.getLogger(__name__)


from django.http import JsonResponse, HttpResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote, AlumniFeedback, DepartmentStudent
from .serializers import DepartmentPollSerializer, DepartmentPollCreateSerializer, DepartmentVoteSerializer, AlumniFeedbackSerializer
import logging

logger = logging.getLogger(__name__)

@api_view(['GET'])
def feedback_list(request):
    logger.debug(f"Received GET request for /api/feedbacks/ with session: {request.session.get('department_id')}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("feedback_list: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"feedback_list: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    # Fetch feedbacks for this department (for_dept=1 and department_id=dept_id)
    feedbacks = AlumniFeedback.objects.filter(for_dept=True, department_id=dept_id)
    serializer = AlumniFeedbackSerializer(feedbacks, many=True)
    logger.info(f"feedback_list: Fetched {len(serializer.data)} feedbacks for dept_id={dept_id}")
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def feedback_detail(request, pk):
    logger.debug(f"Received PUT request for /api/feedbacks/{pk}/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("feedback_detail: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"feedback_detail: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        feedback = AlumniFeedback.objects.get(id=pk, for_dept=True, department_id=dept_id)
    except AlumniFeedback.DoesNotExist:
        logger.error(f"feedback_detail: Feedback not found: pk={pk}, dept_id={dept_id}")
        return Response({"message": "Feedback not found"}, status=status.HTTP_404_NOT_FOUND)
    
    serializer = AlumniFeedbackSerializer(feedback, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        logger.info(f"feedback_detail: Feedback {pk} updated successfully by dept_id={dept_id}")
        return Response({
            "message": "Feedback updated successfully!",
            "data": serializer.data
        }, status=status.HTTP_200_OK)
    logger.error(f"feedback_detail: Validation failed: {serializer.errors}")
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def feedback_delete(request, pk):
    logger.debug(f"Received DELETE request for /api/feedbacks/{pk}/delete/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("feedback_delete: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"feedback_delete: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        feedback = AlumniFeedback.objects.get(id=pk, for_dept=True, department_id=dept_id)
    except AlumniFeedback.DoesNotExist:
        logger.error(f"feedback_delete: Feedback not found: pk={pk}, dept_id={dept_id}")
        return Response({"message": "Feedback not found"}, status=status.HTTP_404_NOT_FOUND)
    
    feedback.delete()
    logger.info(f"feedback_delete: Feedback {pk} deleted successfully by dept_id={dept_id}")
    return Response({"message": "Feedback deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
def bulk_mark_read(request):
    logger.debug(f"Received POST request for /api/feedbacks/bulk-read/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("bulk_mark_read: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"bulk_mark_read: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    ids = request.data.get('ids', [])
    if not ids:
        return Response({"message": "No IDs provided"}, status=status.HTTP_400_BAD_REQUEST)
    
    updated_count = AlumniFeedback.objects.filter(id__in=ids, for_dept=True, department_id=dept_id).update(is_read=True)
    logger.info(f"bulk_mark_read: Marked {updated_count} feedbacks as read by dept_id={dept_id}")
    return Response({"message": f"Marked {updated_count} feedbacks as read"}, status=status.HTTP_200_OK)

@api_view(['POST'])
def bulk_delete(request):
    logger.debug(f"Received POST request for /api/feedbacks/bulk-delete/ with data: {request.data}")
    dept_id = request.session.get('department_id')
    if not dept_id:
        logger.error("bulk_delete: No department_id in session")
        return Response({"message": "Authentication required. Please log in again."}, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        department = DepartmentCredentials.objects.get(department_id=dept_id)
    except DepartmentCredentials.DoesNotExist:
        logger.warning(f"bulk_delete: Department not registered: dept_id={dept_id}")
        return Response({"message": "Department not registered"}, status=status.HTTP_404_NOT_FOUND)
    
    ids = request.data.get('ids', [])
    if not ids:
        return Response({"message": "No IDs provided"}, status=status.HTTP_400_BAD_REQUEST)
    
    deleted_count = AlumniFeedback.objects.filter(id__in=ids, for_dept=True, department_id=dept_id).delete()[0]
    logger.info(f"bulk_delete: Deleted {deleted_count} feedbacks by dept_id={dept_id}")
    return Response({"message": f"Deleted {deleted_count} feedbacks"}, status=status.HTTP_200_OK)




from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials, DepartmentDegree, DepartmentStudent
import json
import logging

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def edit_degree(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            degree_id = data.get('degree_id')
            degree_name = data.get('degree_name')
            duration_years = data.get('duration_years')
            if not degree_id or not degree_name or not duration_years:
                logger.error("edit_degree: Missing degree_id, degree_name, or duration_years")
                return JsonResponse({'status': 'error', 'message': 'Degree ID, Degree Name, and Duration Years are required'}, status=400)
            
            logger.debug(f"edit_degree: Editing degree_id={degree_id}, degree_name={degree_name}, duration_years={duration_years}")
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"edit_degree: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            degree.degree_name = degree_name
            degree.duration_years = duration_years
            degree.save()
            return JsonResponse({'status': 'success', 'message': 'Degree updated successfully'})
        except json.JSONDecodeError:
            logger.error("edit_degree: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"edit_degree: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def delete_degree(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            degree_id = data.get('degree_id')
            if not degree_id:
                logger.error("delete_degree: Missing degree_id")
                return JsonResponse({'status': 'error', 'message': 'Degree ID is required'}, status=400)
            
            logger.debug(f"delete_degree: Deleting degree_id={degree_id}")
            try:
                degree = DepartmentDegree.objects.get(id=degree_id)
                # Check if there are associated students
                if DepartmentStudent.objects.filter(degree_id=degree).exists():
                    logger.warning(f"delete_degree: Degree has associated students, degree_id={degree_id}")
                    return JsonResponse({'status': 'error', 'message': 'Cannot delete degree with associated students'}, status=400)
                degree.delete()
                return JsonResponse({'status': 'success', 'message': 'Degree deleted successfully'})
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"delete_degree: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
        except json.JSONDecodeError:
            logger.error("delete_degree: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"delete_degree: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def delete_all_degrees(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            if not dept_id:
                logger.error("delete_all_degrees: Missing department_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)
            
            logger.debug(f"delete_all_degrees: Deleting all degrees for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"delete_all_degrees: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Check if any degrees have associated students
            degrees = DepartmentDegree.objects.filter(department_id=department)
            for degree in degrees:
                if DepartmentStudent.objects.filter(degree_id=degree).exists():
                    logger.warning(f"delete_all_degrees: Degree has associated students, degree_id={degree.id}")
                    return JsonResponse({'status': 'error', 'message': 'Cannot delete degrees with associated students'}, status=400)
            
            degrees.delete()
            return JsonResponse({'status': 'success', 'message': 'All degrees deleted successfully'})
        except json.JSONDecodeError:
            logger.error("delete_all_degrees: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"delete_all_degrees: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from .models import DepartmentStudent
import json

@csrf_exempt
def delete_all_students(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            department_id = data.get('department_id')
            degree_id = data.get('degree_id')

            if not department_id or not degree_id:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Department ID and Degree ID are required'
                }, status=400)

            # Delete all students for the given department_id and degree_id
            deleted_count, _ = DepartmentStudent.objects.filter(
                department_id=department_id,
                degree_id=degree_id
            ).delete()

            return JsonResponse({
                'status': 'success',
                'message': f'Successfully deleted {deleted_count} students'
            })
        except Exception as e:
            return JsonResponse({
                'status': 'error',
                'message': f'Error deleting students: {str(e)}'
            }, status=500)
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method'
    }, status=405)


from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.utils import get_column_letter
import io

def download_student_template(request):
    try:
        # Create a new workbook and select the active sheet
        wb = Workbook()
        ws = wb.active
        ws.title = "Students"

        # Define the column headers
        headers = [
            "regno",
            "name",
            "email",
            "phone",
            "department_name",
            "degree_name",
            "start_year",
            "end_year",
            "blood_group",
        ]

        # Write headers to the first row
        for col_num, header in enumerate(headers, 1):
            ws[f"{get_column_letter(col_num)}1"] = header

        # Optional: Set column widths for better readability
        column_widths = {
            "A": 15,  # regno
            "B": 20,  # name
            "C": 25,  # email
            "D": 15,  # phone
            "E": 20,  # department_name
            "F": 20,  # degree_name
            "G": 10,  # start_year
            "H": 10,  # end_year
            "I": 10,  # blood_group
        }
        for col, width in column_widths.items():
            ws.column_dimensions[col].width = width

        # Save the workbook to a BytesIO buffer
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        # Create the HTTP response with the Excel file
        response = HttpResponse(
            buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response["Content-Disposition"] = 'attachment; filename="Student_Upload_Template.xlsx"'
        return response
    except Exception as e:
        return HttpResponse(
            content=f"Error generating template: {str(e)}",
            status=500,
            content_type="text/plain",
        )


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree
import logging

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree
import logging
import json

logger = logging.getLogger(__name__)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree
import logging

logger = logging.getLogger(__name__)

@csrf_exempt
def get_total_degrees(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'GET':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_total_degrees: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            logger.debug(f"get_total_degrees: Fetching degrees for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_total_degrees: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            degrees = DepartmentDegree.objects.filter(department_id=department).values('id', 'degree_name', 'duration_years')
            degrees_list = list(degrees)  # Convert queryset to list for JSON serialization
            total_degrees = len(degrees_list)  # Calculate count from the list
            logger.info(f"get_total_degrees: Found {total_degrees} degrees for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'total_degrees': total_degrees,
                'degrees': degrees_list
            })
        except Exception as e:
            logger.error(f"get_total_degrees: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree, DepartmentStudent, AlumniProfiles
import logging
from django.db import models  


logger = logging.getLogger(__name__)

@csrf_exempt
def get_active_alumni_count(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'GET':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_active_alumni_count: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            logger.debug(f"get_active_alumni_count: Fetching active alumni count for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_active_alumni_count: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Count students whose email or regno exists in alumni_profiles
            active_alumni_count = DepartmentStudent.objects.filter(
                department_id=dept_id
            ).filter(
                models.Q(email__in=AlumniProfiles.objects.values('email')) |
                models.Q(regno__in=AlumniProfiles.objects.values('regno'))
            ).count()
            
            logger.info(f"get_active_alumni_count: Found {active_alumni_count} active alumni for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'active_alumni_count': active_alumni_count
            })
        except Exception as e:
            logger.error(f"get_active_alumni_count: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentStudent, JobPosts
import logging

logger = logging.getLogger(__name__)

@csrf_exempt
def get_total_jobs_posted(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'GET':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_total_jobs_posted: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            logger.debug(f"get_total_jobs_posted: Fetching job posts count for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_total_jobs_posted: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Count job posts where user_email matches emails in department_students for the given department
            total_jobs_posted = JobPosts.objects.filter(
                user_email__in=DepartmentStudent.objects.filter(department_id=dept_id).values('email')
            ).count()
            
            logger.info(f"get_total_jobs_posted: Found {total_jobs_posted} job posts for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'total_jobs_posted': total_jobs_posted
            })
        except Exception as e:
            logger.error(f"get_total_jobs_posted: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentStudent, JobPosts
from django.db.models import Count
import logging

logger = logging.getLogger(__name__)
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentStudent, JobPosts
import logging
from django.db.models import Count

logger = logging.getLogger(__name__)

@csrf_exempt
def get_jobs_by_company_and_location(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'GET':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_jobs_by_company_and_location: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            logger.debug(f"get_jobs_by_company_and_location: Fetching job posts for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_jobs_by_company_and_location: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Fetch job posts where user_email matches department_students emails
            student_emails = DepartmentStudent.objects.filter(department_id=dept_id).values_list('email', flat=True)
            jobs_by_company = JobPosts.objects.filter(
                user_email__in=student_emails
            ).values('company_name').annotate(total_jobs=Count('id')).order_by('-total_jobs')
            
            # Fetch company-location mapping
            company_location_mapping = JobPosts.objects.filter(
                user_email__in=student_emails
            ).values('company_name', 'location').annotate(total_jobs=Count('id')).order_by('company_name', 'location')
            
            logger.info(f"get_jobs_by_company_and_location: Found {len(jobs_by_company)} companies and {len(company_location_mapping)} company-location pairs for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'jobs_by_company': list(jobs_by_company),
                'company_location_mapping': list(company_location_mapping)
            })
        except Exception as e:
            logger.error(f"get_jobs_by_company_and_location: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)



from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials, DepartmentDegree, AlumniProfiles
import json
import logging
from datetime import datetime

# Set up logging
logger = logging.getLogger(__name__)


import logging
import json
from datetime import datetime
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree, AlumniProfiles


import logging
import json
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import DepartmentCredentials, DepartmentDegree, AlumniProfiles

# Set up logging
logger = logging.getLogger(__name__)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
import json
import logging
from .models import DepartmentCredentials, DepartmentDegree, AlumniProfiles, DepartmentStudent

logger = logging.getLogger(__name__)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
import json
import logging
from .models import DepartmentCredentials, DepartmentDegree, AlumniProfiles, DepartmentStudent

logger = logging.getLogger(__name__)

@csrf_exempt
def get_degrees(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            if not dept_id:
                logger.error("get_degrees: Missing department_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)
            
            logger.debug(f"get_degrees: Fetching degrees for dept_id={dept_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_degrees: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            degrees = DepartmentDegree.objects.filter(department_id=department).values('id', 'degree_name', 'duration_years')
            return JsonResponse({'status': 'success', 'degrees': list(degrees)})
        except json.JSONDecodeError:
            logger.error("get_degrees: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"get_degrees: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    logger.warning(f"get_degrees: Invalid method {request.method}")
    return HttpResponse(status=405)

@csrf_exempt
def get_active_students(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            degree_id = data.get('degree_id')
            if not dept_id or not degree_id:
                logger.error("get_active_students: Missing department_id or degree_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID and Degree ID are required'}, status=400)
            
            logger.debug(f"get_active_students: Fetching students for dept_id={dept_id}, degree_id={degree_id}")
            try:
                department = DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_active_students: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            try:
                degree = DepartmentDegree.objects.get(id=degree_id, department_id=department)
            except DepartmentDegree.DoesNotExist:
                logger.warning(f"get_active_students: Degree not found, degree_id={degree_id}")
                return JsonResponse({'status': 'error', 'message': 'Degree not found'}, status=404)
            
            # Fetch students from alumni_profiles
            students = AlumniProfiles.objects.filter(
                department_id=dept_id,
                degree_id=degree_id
            ).select_related().values(
                'regno', 'name', 'email', 'phone', 'blood_group', 'dob',
                'about', 'location', 'profile_picture_url', 'linkedin_url',
                'github_url', 'portfolio_url', 'education_details', 'experience_details',
                'avatar_config'
            )
            
            # Format student data
            formatted_students = []
            for student in students:
                # Ensure education_details is a list (handle JSON parsing if stored as string)
                education_details = student['education_details']
                if isinstance(education_details, str):
                    try:
                        education_details = json.loads(education_details)
                    except json.JSONDecodeError:
                        logger.warning(f"get_active_students: Invalid JSON in education_details for regno={student['regno']}")
                        education_details = []
                
                # Ensure experience_details is a list (handle JSON parsing if stored as string)
                experience_details = student['experience_details']
                if isinstance(experience_details, str):
                    try:
                        experience_details = json.loads(experience_details)
                    except json.JSONDecodeError:
                        logger.warning(f"get_active_students: Invalid JSON in experience_details for regno={student['regno']}")
                        experience_details = []
                
                # Fetch batch from department_students
                batch_text = '-'
                try:
                    dept_student = DepartmentStudent.objects.get(
                        regno=student['regno'],
                        department_id=dept_id,
                        degree_id=degree_id
                    )
                    start_year = dept_student.start_year or '-'
                    end_year = dept_student.end_year or '-'
                    batch_text = f"{start_year}-{end_year}"
                except DepartmentStudent.DoesNotExist:
                    logger.warning(f"get_active_students: No department student found for regno={student['regno']}")
                
                # Log the data for debugging
                logger.debug(f"get_active_students: Student regno={student['regno']}, education_details={education_details}, experience_details={experience_details}")
                
                formatted_students.append({
                    'regno': student['regno'],
                    'name': student['name'] or '-',
                    'email': student['email'] or '-',
                    'phone': student['phone'] or '-',
                    'blood_group': student['blood_group'] or '-',
                    'dob': student['dob'].strftime('%Y-%m-%d') if student['dob'] else '-',
                    'about': student['about'] or '-',
                    'location': student['location'] or '-',
                    'profile_picture_url': student['profile_picture_url'] or '-',
                    'linkedin_url': student['linkedin_url'] or '-',
                    'github_url': student['github_url'] or '-',
                    'portfolio_url': student['portfolio_url'] or '-',
                    'education_details': education_details or [],
                    'experience_details': experience_details or [],
                    'avatar_config': student['avatar_config'] or '-',
                    'batch': batch_text
                })
            
            logger.info(f"get_active_students: Found {len(formatted_students)} students")
            return JsonResponse({'status': 'success', 'students': formatted_students})
        except json.JSONDecodeError:
            logger.error("get_active_students: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"get_active_students: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
    logger.warning(f"get_active_students: Invalid method {request.method}")
    return HttpResponse(status=405)



from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials, DepartmentDegree, DepartmentStudent
import json
import logging

# Set up logging
logger = logging.getLogger(__name__)
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials
import json
import logging

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def get_pending_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_pending_jobs: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            logger.debug(f"get_pending_jobs: Fetching pending jobs for dept_id={dept_id}")
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_pending_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Fetch jobs that haven't been verified, filtered by department_id
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT jp.*, ap.name as alumni_name, ap.phone as alumni_phone, 0 as verified
                    FROM job_posts jp
                    LEFT JOIN alumni_profiles ap ON jp.user_email = ap.email
                    LEFT JOIN verified_jobs vj ON jp.job_id = vj.job_id
                    WHERE vj.job_id IS NULL AND jp.department_id = %s
                """, [dept_id])
                columns = [col[0] for col in cursor.description]
                jobs = [dict(zip(columns, row)) for row in cursor.fetchall()]
            
            logger.debug(f"get_pending_jobs: Fetched {len(jobs)} pending jobs for dept_id={dept_id}")
            return JsonResponse({'status': 'success', 'jobs': jobs})
        except Exception as e:
            logger.error(f"get_pending_jobs: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)


@csrf_exempt
def verify_job(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            job_id = data.get('job_id')
            department_id = data.get('department_id')

            if not job_id:
                logger.error("verify_job: Missing job_id")
                return JsonResponse({'status': 'error', 'message': 'Job ID is required'}, status=400)
            
            if not department_id:
                logger.error("verify_job: Missing department_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)

            # Validate department_id exists
            try:
                DepartmentCredentials.objects.get(department_id=department_id)
            except DepartmentCredentials.DoesNotExist:
                logger.error(f"verify_job: Invalid department_id={department_id}")
                return JsonResponse({'status': 'error', 'message': 'Invalid Department ID'}, status=400)

            logger.debug(f"verify_job: Verifying job_id={job_id} by department_id={department_id}")
            with connection.cursor() as cursor:
                # Check if job exists
                cursor.execute("SELECT COUNT(*) FROM job_posts WHERE job_id = %s", [job_id])
                if cursor.fetchone()[0] == 0:
                    logger.warning(f"verify_job: Job not found, job_id={job_id}")
                    return JsonResponse({'status': 'error', 'message': 'Job not found'}, status=404)
                
                # Insert into verified_jobs table
                cursor.execute(
                    """
                    INSERT INTO verified_jobs (job_id, verified_at, verified_by_department_id)
                    VALUES (%s, NOW(), %s)
                    """,
                    [job_id, department_id]
                )
            
            return JsonResponse({'status': 'success', 'message': 'Job verified successfully'})
        except json.JSONDecodeError:
            logger.error("verify_job: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"verify_job: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
    return HttpResponse(status=405)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials
import json
import logging

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def get_verified_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_verified_jobs: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_verified_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Fetch verified jobs with alumni details, filtered by department_id, and include degree_name
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT jp.*, ap.name as alumni_name, ap.profile_picture_url as alumni_profile_picture,
                           ap.email as alumni_email, ap.phone as alumni_phone, ap.location as alumni_location,
                           ap.dob as alumni_dob, ap.about as alumni_about, ap.education_details,
                           ap.experience_details, ap.linkedin_url, ap.github_url, ap.portfolio_url,
                           dd.degree_name, 1 as verified
                    FROM job_posts jp
                    LEFT JOIN alumni_profiles ap ON jp.user_email = ap.email
                    LEFT JOIN department_degrees dd ON jp.degree_id = dd.id
                    INNER JOIN verified_jobs vj ON jp.job_id = vj.job_id
                    WHERE jp.department_id = %s
                """, [dept_id])
                columns = [col[0] for col in cursor.description]
                jobs = [dict(zip(columns, row)) for row in cursor.fetchall()]
            
            logger.debug(f"get_verified_jobs: Fetched {len(jobs)} verified jobs for dept_id={dept_id}")
            return JsonResponse({'status': 'success', 'jobs': jobs})
        except Exception as e:
            logger.error(f"get_verified_jobs: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
import json
import logging
from datetime import datetime

# Set up logging
logger = logging.getLogger(__name__)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials
import json
import logging
from datetime import datetime

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def get_past_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("get_past_jobs: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_past_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            # Fetch jobs with expired deadlines (past jobs), filtered by department_id, and include degree_name
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT jp.*, ap.name as alumni_name, ap.profile_picture_url as alumni_profile_picture,
                           ap.email as alumni_email, ap.phone as alumni_phone, ap.location as alumni_location,
                           ap.dob as alumni_dob, ap.about as alumni_about, ap.education_details,
                           ap.experience_details, ap.linkedin_url, ap.github_url, ap.portfolio_url,
                           dd.degree_name, 1 as verified
                    FROM job_posts jp
                    LEFT JOIN alumni_profiles ap ON jp.user_email = ap.email
                    LEFT JOIN department_degrees dd ON jp.degree_id = dd.id
                    INNER JOIN verified_jobs vj ON jp.job_id = vj.job_id
                    WHERE jp.application_deadline < %s AND jp.department_id = %s
                """, [datetime.now(), dept_id])
                columns = [col[0] for col in cursor.description]
                jobs = [dict(zip(columns, row)) for row in cursor.fetchall()]
            
            logger.debug(f"get_past_jobs: Fetched {len(jobs)} past jobs for dept_id={dept_id}")
            return JsonResponse({'status': 'success', 'jobs': jobs})
        except Exception as e:
            logger.error(f"get_past_jobs: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': 'Server error'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def delete_job(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("delete_job: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"delete_job: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            data = json.loads(request.body)
            job_id = data.get('job_id')

            if not job_id:
                logger.error("delete_job: Missing job_id")
                return JsonResponse({'status': 'error', 'message': 'Job ID is required'}, status=400)

            logger.debug(f"delete_job: Deleting job_id={job_id} for dept_id={dept_id}")
            with connection.cursor() as cursor:
                # Delete from verified_jobs table first (if exists), filtered by department_id
                cursor.execute("""
                    DELETE FROM verified_jobs 
                    WHERE job_id = %s AND verified_by_department_id = %s
                """, [job_id, dept_id])
                
                # Delete from job_posts table, filtered by department_id
                cursor.execute("""
                    DELETE FROM job_posts 
                    WHERE job_id = %s AND department_id = %s
                """, [job_id, dept_id])
                
                if cursor.rowcount == 0:
                    logger.warning(f"delete_job: Job not found or not belonging to dept_id={dept_id}, job_id={job_id}")
                    return JsonResponse({'status': 'error', 'message': 'Job not found'}, status=404)

            return JsonResponse({'status': 'success', 'message': 'Job deleted successfully'})
        except json.JSONDecodeError:
            logger.error("delete_job: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"delete_job: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
    return HttpResponse(status=405)

@csrf_exempt
def delete_all_past_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            dept_id = request.session.get('department_id')
            if not dept_id:
                logger.error("delete_all_past_jobs: No department_id in session")
                return JsonResponse({'status': 'error', 'message': 'Authentication required. Please log in again.'}, status=401)
            
            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"delete_all_past_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)
            
            with connection.cursor() as cursor:
                # Delete from verified_jobs for past jobs in this department
                cursor.execute("""
                    DELETE FROM verified_jobs
                    WHERE job_id IN (
                        SELECT jp.job_id FROM job_posts jp
                        INNER JOIN verified_jobs vj ON jp.job_id = vj.job_id
                        WHERE jp.application_deadline < %s AND jp.department_id = %s
                    ) AND verified_by_department_id = %s
                """, [datetime.now(), dept_id, dept_id])
                
                # Delete from job_posts where jobs are past and belong to this department
                cursor.execute("""
                    DELETE FROM job_posts
                    WHERE job_id IN (
                        SELECT jp.job_id FROM job_posts jp
                        INNER JOIN verified_jobs vj ON jp.job_id = vj.job_id
                        WHERE jp.application_deadline < %s AND jp.department_id = %s
                    )
                """, [datetime.now(), dept_id])
                
                deleted_count = cursor.rowcount
                logger.debug(f"delete_all_past_jobs: Deleted {deleted_count} past jobs for dept_id={dept_id}")

            return JsonResponse({'status': 'success', 'message': f'Deleted {deleted_count} past jobs successfully'})
        except Exception as e:
            logger.error(f"delete_all_past_jobs: Unexpected error: {str(e)}")
            return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
    return HttpResponse(status=405)


from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials
import json
import logging
from datetime import datetime

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def get_active_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            company_name = data.get('company_name', '').strip()
            alumni_name = data.get('alumni_name', '').strip()
            start_year = data.get('start_year', '').strip()
            end_year = data.get('end_year', '').strip()

            if not dept_id:
                logger.error("get_active_jobs: Missing department_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)

            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_active_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)

            # Format timestamp for MySQL
            current_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

            query = """
                SELECT jp.*, ap.name as alumni_name, ap.profile_picture_url as alumni_profile_picture,
                       ap.email as alumni_email, ap.phone as alumni_phone, ap.location as alumni_location,
                       ap.dob as alumni_dob, ap.about as alumni_about, ap.education_details,
                       ap.experience_details, ap.linkedin_url, ap.github_url, ap.portfolio_url, 1 as verified
                FROM job_posts jp
                LEFT JOIN alumni_profiles ap ON jp.user_email = ap.email
                INNER JOIN verified_jobs vj ON jp.job_id = vj.job_id
                WHERE jp.application_deadline >= %s
            """
            params = [current_time]
            
            if company_name:
                query += " AND LOWER(jp.company_name) LIKE %s"
                params.append(f'%{company_name.lower()}%')
            if alumni_name:
                query += " AND LOWER(ap.name) LIKE %s"
                params.append(f'%{alumni_name.lower()}%')
            # Temporarily disable JSON filters
            # if start_year:
            #     query += " AND ap.education_details LIKE %s"
            #     params.append(f'%{start_year}%')
            # if end_year:
            #     query += " AND ap.education_details LIKE %s"
            #     params.append(f'%{end_year}%')

            logger.debug(f"get_active_jobs: Executing query: {query} with params: {params}")

            with connection.cursor() as cursor:
                cursor.execute(query, params)
                columns = [col[0] for col in cursor.description]
                jobs = [dict(zip(columns, row)) for row in cursor.fetchall()]
                
                # Log raw data for debugging
                logger.debug(f"get_active_jobs: Raw rows: {jobs}")
            
            logger.debug(f"get_active_jobs: Fetched {len(jobs)} active jobs for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'jobs': jobs,
                'query': query,
                'params': params,
                'row_count': len(jobs)
            })
        except json.JSONDecodeError:
            logger.error("get_active_jobs: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"get_active_jobs: Unexpected error: {str(e)}")
            return JsonResponse({
                'status': 'error',
                'message': f'Server error: {str(e)}',
                'query': query,
                'params': params
            }, status=500)
    return HttpResponse(status=405)
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import connection
from .models import DepartmentCredentials
import json
import logging
from datetime import datetime
from django.utils import timezone

# Set up logging
logger = logging.getLogger(__name__)

@csrf_exempt
def get_alumni_and_jobs(request):
    if request.method == 'OPTIONS':
        return HttpResponse(status=200)
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            dept_id = data.get('department_id')
            company_name = data.get('company_name', '').strip()
            alumni_name = data.get('alumni_name', '').strip()
            start_year = data.get('start_year', '').strip()
            end_year = data.get('end_year', '').strip()
            include_unverified = data.get('include_unverified', False)

            if not dept_id:
                logger.error("get_alumni_and_jobs: Missing department_id")
                return JsonResponse({'status': 'error', 'message': 'Department ID is required'}, status=400)

            try:
                DepartmentCredentials.objects.get(department_id=dept_id)
            except DepartmentCredentials.DoesNotExist:
                logger.warning(f"get_alumni_and_jobs: Department not found, dept_id={dept_id}")
                return JsonResponse({'status': 'error', 'message': 'Department not found'}, status=404)

            # Use timezone-aware datetime in IST
            current_time = timezone.now().astimezone(timezone.get_current_timezone()).strftime('%Y-%m-%d %H:%M:%S')
            logger.debug(f"get_alumni_and_jobs: Current server time (IST): {current_time}")

            # Base query
            query = """
                SELECT DISTINCT ap.regno, ap.name as alumni_name, ap.profile_picture_url as alumni_profile_picture,
                       ap.email as alumni_email, ap.phone as alumni_phone, ap.location as alumni_location,
                       ap.dob as alumni_dob, ap.about as alumni_about, ap.education_details,
                       ap.experience_details, ap.linkedin_url, ap.github_url, ap.portfolio_url,
                       jp.job_id, jp.job_title, jp.company_name as job_company_name, jp.location as job_location,
                       jp.application_url, jp.job_type, jp.application_deadline, jp.job_description,
                       jp.qualifications, jp.skills, jp.salary_min, jp.salary_max, jp.salary_negotiable,
                       jp.stipend_min, jp.stipend_max, jp.stipend_based_on_performance,
                       jp.duration_value, jp.duration_type, CASE WHEN vj.job_id IS NOT NULL THEN 1 ELSE 0 END as verified
                FROM alumni_profiles ap
                LEFT JOIN job_posts jp ON ap.email = jp.user_email
                LEFT JOIN verified_jobs vj ON jp.job_id = vj.job_id
                WHERE 1=1
            """
            params = []

            # Apply filters only if experience_details is valid JSON
            if company_name:
                query += " AND JSON_VALID(ap.experience_details) AND JSON_CONTAINS_PATH(ap.experience_details, 'one', '$[*].company_name') AND LOWER(JSON_EXTRACT(ap.experience_details, '$[*].company_name')) LIKE %s"
                params.append(f'%{company_name.lower()}%')
            if alumni_name:
                query += " AND LOWER(ap.name) LIKE %s"
                params.append(f'%{alumni_name.lower()}%')
            if start_year:
                query += " AND JSON_VALID(ap.experience_details) AND JSON_CONTAINS_PATH(ap.experience_details, 'one', '$[*].start_year') AND JSON_EXTRACT(ap.experience_details, '$[*].start_year') LIKE %s"
                params.append(f'%{start_year}%')
            if end_year:
                query += " AND JSON_VALID(ap.experience_details) AND JSON_CONTAINS_PATH(ap.experience_details, 'one', '$[*].end_year') AND JSON_EXTRACT(ap.experience_details, '$[*].end_year') LIKE %s"
                params.append(f'%{end_year}%')
            if not include_unverified:
                query += " AND (vj.job_id IS NOT NULL)"

            logger.debug(f"get_alumni_and_jobs: Executing query: {query} with params: {params}")

            with connection.cursor() as cursor:
                cursor.execute(query, params)
                columns = [col[0] for col in cursor.description]
                rows = [dict(zip(columns, row)) for row in cursor.fetchall()]

                # Log rows with invalid JSON for debugging
                cursor.execute("SELECT regno, experience_details FROM alumni_profiles WHERE JSON_VALID(experience_details) = 0")
                invalid_json_rows = cursor.fetchall()
                for row in invalid_json_rows:
                    logger.warning(f"get_alumni_and_jobs: Invalid JSON in experience_details for regno={row[0]}: {row[1]}")

                # Group by alumni to handle multiple jobs
                alumni_data = {}
                for row in rows:
                    regno = row['regno']
                    if regno not in alumni_data:
                        alumni_data[regno] = {
                            'regno': regno,
                            'alumni_name': row['alumni_name'],
                            'alumni_email': row['alumni_email'],
                            'alumni_phone': row['alumni_phone'],
                            'alumni_location': row['alumni_location'],
                            'alumni_dob': row['alumni_dob'],
                            'alumni_about': row['alumni_about'],
                            'education_details': row['education_details'],
                            'experience_details': row['experience_details'],
                            'linkedin_url': row['linkedin_url'],
                            'github_url': row['github_url'],
                            'portfolio_url': row['portfolio_url'],
                            'jobs': []
                        }
                    if row['job_id']:
                        alumni_data[regno]['jobs'].append({
                            'job_id': row['job_id'],
                            'job_title': row['job_title'],
                            'company_name': row['job_company_name'],
                            'location': row['job_location'],
                            'application_url': row['application_url'],
                            'job_type': row['job_type'],
                            'application_deadline': row['application_deadline'],
                            'job_description': row['job_description'],
                            'qualifications': row['qualifications'],
                            'skills': row['skills'],
                            'salary_min': row['salary_min'],
                            'salary_max': row['salary_max'],
                            'salary_negotiable': row['salary_negotiable'],
                            'stipend_min': row['stipend_min'],
                            'stipend_max': row['stipend_max'],
                            'stipend_based_on_performance': row['stipend_based_on_performance'],
                            'duration_value': row['duration_value'],
                            'duration_type': row['duration_type']
                        })

                # Convert to list for response
                results = list(alumni_data.values())
                
                # Log final results
                logger.debug(f"get_alumni_and_jobs: Processed results: {results}")
            
            logger.debug(f"get_alumni_and_jobs: Fetched {len(results)} alumni for dept_id={dept_id}")
            return JsonResponse({
                'status': 'success',
                'alumni': results,
                'query': query,
                'params': params,
                'row_count': len(results),
                'server_time': current_time
            })
        except json.JSONDecodeError:
            logger.error("get_alumni_and_jobs: Invalid JSON in request body")
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)
        except Exception as e:
            logger.error(f"get_alumni_and_jobs: Unexpected error: {str(e)}")
            return JsonResponse({
                'status': 'error',
                'message': f'Server error: {str(e)}',
                'query': query,
                'params': params
            }, status=500)
    return HttpResponse(status=405)
