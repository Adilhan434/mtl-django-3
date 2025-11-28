"""Image picker for port pages"""

from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required, user_passes_test
from django.http import JsonResponse
from django.conf import settings
import requests
import os
import json


def is_staff_user(user):
    return user.is_staff


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def image_picker_view(request):
    """Image picker interface"""
    
    # Load approved images
    approved_file = os.path.join(settings.BASE_DIR, 'media', 'approved_images.json')
    approved_images = []
    if os.path.exists(approved_file):
        with open(approved_file, 'r') as f:
            approved_images = json.load(f)
    
    # Get search keywords from prompts
    keywords = [
        'shipping', 'port', 'container', 'cargo', 'vessel', 'harbor',
        'freight', 'logistics', 'transport', 'dock', 'crane', 'ship',
        'ocean', 'maritime', 'loading', 'unloading', 'warehouse',
        'truck', 'car', 'motorcycle', 'vehicle', 'automobile'
    ]
    
    context = {
        'keywords': keywords,
        'approved_count': len(approved_images)
    }
    
    return render(request, 'ai_web_admin/image_picker.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def get_random_image(request):
    """Get random image from Picsum"""
    
    keyword = request.GET.get('keyword', 'shipping')
    
    # Generate random ID based on keyword
    image_ids = list(range(1, 1000))
    image_id = image_ids[hash(keyword) % len(image_ids)]
    
    # Get next image ID
    current_id = int(request.GET.get('current_id', 0))
    if current_id > 0:
        image_id = (current_id + 1) % 1000
    
    image_url = f"https://picsum.photos/id/{image_id}/800/400"
    
    return JsonResponse({
        'success': True,
        'image_url': image_url,
        'image_id': image_id,
        'keyword': keyword
    })


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def approve_image(request):
    """Approve image and save to collection"""
    
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid method'})
    
    image_id = request.POST.get('image_id')
    keyword = request.POST.get('keyword')
    
    if not image_id or not keyword:
        return JsonResponse({'success': False, 'error': 'Missing data'})
    
    # Load approved images
    approved_file = os.path.join(settings.BASE_DIR, 'media', 'approved_images.json')
    approved_images = []
    
    if os.path.exists(approved_file):
        with open(approved_file, 'r') as f:
            approved_images = json.load(f)
    
    # Add new image
    image_data = {
        'id': int(image_id),
        'keyword': keyword,
        'url': f"https://picsum.photos/id/{image_id}/1200/600"
    }
    
    # Check if already exists
    if not any(img['id'] == int(image_id) for img in approved_images):
        approved_images.append(image_data)
        
        # Save to file
        os.makedirs(os.path.dirname(approved_file), exist_ok=True)
        with open(approved_file, 'w') as f:
            json.dump(approved_images, f, indent=2)
    
    return JsonResponse({
        'success': True,
        'total_approved': len(approved_images)
    })


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def approved_images_list(request):
    """List all approved images"""
    
    approved_file = os.path.join(settings.BASE_DIR, 'media', 'approved_images.json')
    approved_images = []
    
    if os.path.exists(approved_file):
        with open(approved_file, 'r') as f:
            approved_images = json.load(f)
    
    return render(request, 'ai_web_admin/approved_images.html', {
        'images': approved_images
    })
