# serializers.py
from rest_framework import serializers
from .models import Newsletter, NewsletterImage, DepartmentCredentials

class NewsletterImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = NewsletterImage
        fields = ['id', 'image']
        read_only_fields = ['newsletter']

    def get_image(self, obj):
        if obj.image:
            return obj.image.url
        return None

class NewsletterSerializer(serializers.ModelSerializer):
    images = NewsletterImageSerializer(many=True, read_only=True, source='images.all')
    uploaded_images = serializers.ListField(
        child=serializers.ImageField(), write_only=True, required=False
    )

    class Meta:
        model = Newsletter
        fields = ['id', 'title', 'subtitle', 'description', 'url', 'status', 'created_at', 'updated_at', 'images', 'uploaded_images', 'department_id']
        read_only_fields = ['created_at', 'updated_at', 'created_by', 'department_id']

    def validate(self, data):
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        if not dept_id:
            raise serializers.ValidationError("Authentication required. Please log in again.")
        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found. Please log in again.")
        return data

    def create(self, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found")
        validated_data['created_by'] = department
        validated_data['department_id'] = department
        newsletter = Newsletter.objects.create(**validated_data)
        for image in uploaded_images:
            try:
                # Save locally instead of Cloudinary
                from django.core.files.storage import default_storage
                from django.core.files.base import ContentFile
                import os
                base_name, ext = os.path.splitext(image.name)
                ext = ext.lower()
                filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                    sanitized_filename = f"{filename}{ext}"
                else:
                    raise serializers.ValidationError(f"Unsupported image format: {image.name}")
                file_name = default_storage.save(f'newsletters/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                NewsletterImage.objects.create(
                    newsletter=newsletter,
                    image=file_name
                )
            except Exception as e:
                newsletter.delete()
                raise serializers.ValidationError(f"Failed to upload image: {str(e)}")
        return newsletter

    def update(self, instance, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found")
        validated_data['department_id'] = department
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for image in uploaded_images:
            try:
                # Save locally instead of Cloudinary
                from django.core.files.storage import default_storage
                from django.core.files.base import ContentFile
                import os
                base_name, ext = os.path.splitext(image.name)
                ext = ext.lower()
                filename = re.sub(r'[^a-zA-Z0-9._-]', '_', base_name)
                if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
                    sanitized_filename = f"{filename}{ext}"
                else:
                    raise serializers.ValidationError(f"Unsupported image format: {image.name}")
                file_name = default_storage.save(f'newsletters/{dept_id}/{sanitized_filename}', ContentFile(image.read()))
                NewsletterImage.objects.create(
                    newsletter=instance,
                    image=file_name
                )
            except Exception as e:
                raise serializers.ValidationError(f"Failed to upload image: {str(e)}")
        return instance


# department_portal/serializers.py
from rest_framework import serializers
from .models import DepartmentSuccessStory, DepartmentSuccessStoryImage, DepartmentCredentials
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone
# department_portal/serializers.py
from rest_framework import serializers
from .models import DepartmentSuccessStory, DepartmentSuccessStoryImage, DepartmentCredentials
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone
# department_portal/serializers.py
from rest_framework import serializers
from .models import DepartmentSuccessStory, DepartmentSuccessStoryImage, DepartmentCredentials
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone


from rest_framework import serializers
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote, AlumniFeedback
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)

class DepartmentSuccessStoryImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = DepartmentSuccessStoryImage
        fields = ['id', 'image']
        read_only_fields = ['success_story']

    def get_image(self, obj):
        if obj.image:
            return obj.image.url
        return None

class DepartmentSuccessStorySerializer(serializers.ModelSerializer):
    images = DepartmentSuccessStoryImageSerializer(many=True, read_only=True, source='images.all')
    uploaded_images = serializers.ListField(
        child=serializers.ImageField(), write_only=True, required=False
    )
    expires_at = serializers.DateTimeField(required=False)

    class Meta:
        model = DepartmentSuccessStory
        fields = ['id', 'title', 'description', 'url', 'created_at', 'created_by', 'department_id', 'expires_at', 'images', 'uploaded_images']
        read_only_fields = ['created_at', 'created_by', 'department_id']

    def validate(self, data):
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        if not dept_id:
            raise serializers.ValidationError("Authentication required. Please log in again.")
        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found. Please log in again.")
        return data

    def create(self, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found")
        validated_data['created_by'] = department
        validated_data['department_id'] = department
        validated_data['expires_at'] = validated_data.get('expires_at', timezone.now() + timezone.timedelta(days=365))
        success_story = DepartmentSuccessStory.objects.create(**validated_data)
        for image in uploaded_images:
            try:
                upload_result = cloudinary.uploader.upload(image, folder=f"success_stories/{dept_id}")
                DepartmentSuccessStoryImage.objects.create(
                    success_story=success_story,
                    image=upload_result['public_id']
                )
            except Exception as e:
                success_story.delete()
                raise serializers.ValidationError(f"Failed to upload image: {str(e)}")
        return success_story

    def update(self, instance, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            raise serializers.ValidationError("Department not found")
        validated_data['department_id'] = department
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for image in uploaded_images:
            try:
                upload_result = cloudinary.uploader.upload(image, folder=f"success_stories/{dept_id}")
                DepartmentSuccessStoryImage.objects.create(
                    success_story=instance,
                    image=upload_result['public_id']
                )
            except Exception as e:
                raise serializers.ValidationError(f"Failed to upload image: {str(e)}")
        return instance
from rest_framework import serializers
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote, StudentVote
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)

# Existing serializers (NewsletterImageSerializer, NewsletterSerializer, DepartmentSuccessStoryImageSerializer, DepartmentSuccessStorySerializer) assumed to exist

class DepartmentPollOptionSerializer(serializers.ModelSerializer):
    vote_count = serializers.SerializerMethodField()

    class Meta:
        model = DepartmentPollOption
        fields = ['id', 'text', 'vote_count']

    def get_vote_count(self, obj):
        return obj.votes.count() + obj.student_votes.filter(source='dept').count()

class DepartmentPollSerializer(serializers.ModelSerializer):
    options = DepartmentPollOptionSerializer(many=True, read_only=True)
    is_expired = serializers.SerializerMethodField()
    total_votes = serializers.SerializerMethodField()

    class Meta:
        model = DepartmentPoll
        fields = ['id', 'question', 'created_at', 'deadline', 'is_active', 'is_expired', 'options', 'total_votes']

    def get_is_expired(self, obj):
        return obj.is_expired

    def get_total_votes(self, obj):
        total = 0
        for option in obj.options.all():
            total += option.votes.count() + option.student_votes.filter(source='dept').count()
        return total

class DepartmentPollCreateSerializer(serializers.ModelSerializer):
    options = serializers.ListField(child=serializers.CharField(max_length=100), write_only=True)

    class Meta:
        model = DepartmentPoll
        fields = ['question', 'deadline', 'options']

    def validate_options(self, value):
        if len(value) < 2:
            raise serializers.ValidationError("At least two options are required.")
        if len(value) > 10:
            raise serializers.ValidationError("Maximum 10 options allowed.")
        return value

    def validate(self, data):
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        logger.debug(f"Validating poll creation for dept_id: {dept_id}")
        if not dept_id:
            logger.error("No department_id in session")
            raise serializers.ValidationError("Authentication required. Please log in again.")
        try:
            DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.error(f"Department not found: dept_id={dept_id}")
            raise serializers.ValidationError("Department not found. Please log in again.")
        return data

    def create(self, validated_data):
        options = validated_data.pop('options')
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.error(f"Department not found during poll creation: dept_id={dept_id}")
            raise serializers.ValidationError("Department not found")
        poll = DepartmentPoll.objects.create(
            created_by=department,
            department_id=department,
            **validated_data
        )
        for option_text in options:
            DepartmentPollOption.objects.create(poll=poll, text=option_text)
        logger.info(f"Poll created: poll_id={poll.id}, dept_id={dept_id}")
        return poll

    def update(self, instance, validated_data):
        options = validated_data.pop('options', None)
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.error(f"Department not found during poll update: dept_id={dept_id}")
            raise serializers.ValidationError("Department not found")
        instance.question = validated_data.get('question', instance.question)
        instance.deadline = validated_data.get('deadline', instance.deadline)
        instance.department_id = department
        instance.save()
        if options:
            instance.options.all().delete()
            for option_text in options:
                DepartmentPollOption.objects.create(poll=instance, text=option_text)
        logger.info(f"Poll updated: poll_id={instance.id}, dept_id={dept_id}")
        return instance

class DepartmentVoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = DepartmentVote
        fields = ['poll_option']

    def validate(self, data):
        poll = data['poll_option'].poll
        if poll.is_expired:
            logger.warning(f"Attempt to vote on expired poll: poll_id={poll.id}")
            raise serializers.ValidationError("This poll has expired.")
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        if not dept_id:
            logger.error("No department_id in session for vote")
            raise serializers.ValidationError("Authentication required. Please log in again.")
        try:
            department = DepartmentCredentials.objects.get(department_id=dept_id)
        except DepartmentCredentials.DoesNotExist:
            logger.error(f"Department not found for vote: dept_id={dept_id}")
            raise serializers.ValidationError("Department not found")
        if DepartmentVote.objects.filter(poll_option__poll=poll, department_id=department).exists():
            logger.warning(f"Department already voted: dept_id={dept_id}, poll_id={poll.id}")
            raise serializers.ValidationError("You have already voted in this poll.")
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        dept_id = request.session.get('department_id')
        department = DepartmentCredentials.objects.get(department_id=dept_id)
        validated_data['department_id'] = department
        return super().create(validated_data)


from rest_framework import serializers
from .models import DepartmentCredentials, DepartmentPoll, DepartmentPollOption, DepartmentVote, AlumniFeedback, DepartmentDegree, DepartmentStudent
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)


class AlumniFeedbackSerializer(serializers.ModelSerializer):
    date = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    degree_name = serializers.SerializerMethodField()

    class Meta:
        model = AlumniFeedback
        fields = [
            'id', 'user_name', 'user_email', 'category', 'rating', 'comment', 
            'date', 'is_read', 'is_flagged', 'for_admin', 'for_dept', 
            'department_id', 'degree_id', 'department_name', 'degree_name'
        ]
        read_only_fields = ['id', 'created_at', 'for_admin', 'for_dept', 'department_id', 'degree_id', 'department_name', 'degree_name']

    def get_date(self, obj):
        return obj.created_at.strftime('%Y-%m-%d')

    def get_department_name(self, obj):
        try:
            student = DepartmentStudent.objects.filter(
                email=obj.user_email,
                department_id=obj.department_id,
                degree_id=obj.degree_id
            ).first()
            return student.department_name if student else 'Unknown Department'
        except Exception as e:
            logger.error(f"Error fetching department_name for feedback {obj.id}: {str(e)}")
            return 'Unknown Department'

    def get_degree_name(self, obj):
        try:
            student = DepartmentStudent.objects.filter(
                email=obj.user_email,
                department_id=obj.department_id,
                degree_id=obj.degree_id
            ).first()
            return student.degree_name if student else 'Unknown Degree'
        except Exception as e:
            logger.error(f"Error fetching degree_name for feedback {obj.id}: {str(e)}")
            return 'Unknown Degree'

