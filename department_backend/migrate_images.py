import os
import django
import requests
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
import cloudinary.utils

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from dept_portal.models import DepartmentSuccessStoryImage

images = DepartmentSuccessStoryImage.objects.all()
for img in images:
    if img.image and hasattr(img.image, 'url') and not img.image.url.startswith('/media/'):
        # It's old Cloudinary
        public_id = str(img.image)  # the field value
        try:
            url, _ = cloudinary.utils.cloudinary_url(public_id, secure=True)
            response = requests.get(url)
            if response.status_code == 200:
                filename = public_id.split('/')[-1]
                dept_id = img.success_story.department_id
                file_name = f'success_stories/{dept_id}/{filename}'
                default_storage.save(file_name, ContentFile(response.content))
                img.image = file_name
                img.save()
                print(f'Migrated {public_id} to {file_name}')
            else:
                print(f'Failed to download {public_id}, status {response.status_code}')
        except Exception as e:
            print(f'Error migrating {public_id}: {e}')
    else:
        print(f'Skipping {img.id}, already local or no image')