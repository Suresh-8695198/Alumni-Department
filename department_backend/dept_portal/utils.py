import random
import string
from django.core.mail import send_mail

def generate_otp(length=6):
    return ''.join(random.choices(string.digits, k=length))

def send_otp_email(email, otp):
    subject = 'Department Portal OTP Verification'
    message = f'Your OTP for Department Portal verification is: {otp}'
    from_email = 'periyaruniversity08@gmail.com'
    send_mail(subject, message, from_email, [email])