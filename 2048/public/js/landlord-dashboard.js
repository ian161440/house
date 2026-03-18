// 房东仪表板 JavaScript
let currentLocation = null;
let uploadedImages = [];

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadDashboardData();
    setupEventListeners();
});

// 检查用户认证状态
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/index.html';
        return;
    }
    
    const userData = JSON.parse(user);
    if (userData.role !== 'landlord') {
        alert('您不是房东用户');
        window.location.href = '/index.html';
        return;
    }
    
    document.getElementById('user-name').textContent = userData.username;
}

// 显示仪表板的不同部分
function showDashboardSection(sectionId) {
    // 隐藏所有部分
    const sections = document.querySelectorAll('.dashboard-section');
    sections.forEach(section => section.classList.add('hidden'));
    
    // 显示目标部分
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }
    
    // 更新导航栏活动状态
    const navLinks = document.querySelectorAll('.dashboard-nav .nav-link');
    navLinks.forEach(link => link.classList.remove('active'));
    
    const activeLink = document.querySelector(`[href="#${sectionId}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
    
    // 根据部分加载相应数据
    switch(sectionId) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'properties':
            loadProperties();
            break;
        case 'messages':
            loadMessages();
            break;
        case 'announcements':
            loadAnnouncements();
            break;
    }
}

// 加载仪表板数据
async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        
        // 获取统计数据
        const statsResponse = await fetch('/api/properties/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (statsResponse.ok) {
            const stats = await statsResponse.json();
            document.getElementById('total-properties').textContent = stats.total || 0;
            document.getElementById('pending-properties').textContent = stats.pending || 0;
            document.getElementById('published-properties').textContent = stats.published || 0;
            document.getElementById('unread-messages').textContent = stats.unreadMessages || 0;
        }
    } catch (error) {
        console.error('加载仪表板数据失败:', error);
    }
}

// 设置事件监听器
function setupEventListeners() {
    // 发布房源表单
    const publishForm = document.getElementById('publish-form');
    if (publishForm) {
        publishForm.addEventListener('submit', handlePublishProperty);
    }
    
    // 图片上传
    const imageInput = document.getElementById('property-images');
    if (imageInput) {
        imageInput.addEventListener('change', handleImageUpload);
    }
}

// 获取当前位置
function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                currentLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                
                // 反向地理编码获取地址
                reverseGeocode(currentLocation.latitude, currentLocation.longitude);
                
                alert('位置获取成功！');
            },
            error => {
                console.error('获取位置失败:', error);
                alert('无法获取位置，请手动输入地址');
            }
        );
    } else {
        alert('您的浏览器不支持地理位置功能');
    }
}

// 反向地理编码
async function reverseGeocode(lat, lng) {
    try {
        // 这里使用免费的地理编码服务
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=zh`);
        const data = await response.json();
        
        if (data && data.display_name) {
            document.getElementById('property-address').value = data.display_name;
        }
    } catch (error) {
        console.error('反向地理编码失败:', error);
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const files = event.target.files;
    const preview = document.getElementById('image-preview');
    
    for (let file of files) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const imageItem = document.createElement('div');
                imageItem.className = 'image-preview-item';
                imageItem.innerHTML = `
                    <img src="${e.target.result}" alt="预览">
                    <button type="button" class="remove-btn" onclick="removeImage(this)">×</button>
                `;
                preview.appendChild(imageItem);
                uploadedImages.push(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    }
}

// 移除图片
function removeImage(button) {
    const imageItem = button.parentElement;
    const index = Array.from(imageItem.parentElement.children).indexOf(imageItem);
    uploadedImages.splice(index, 1);
    imageItem.remove();
}

// 添加交通信息项
function addTransportItem() {
    const transportList = document.getElementById('transport-list');
    const newItem = document.createElement('div');
    newItem.className = 'transport-item';
    newItem.innerHTML = `
        <select name="transport-type">
            <option value="subway">地铁</option>
            <option value="bus">公交</option>
        </select>
        <input type="text" name="transport-name" placeholder="站名">
        <input type="text" name="transport-distance" placeholder="距离">
        <button type="button" class="btn btn-danger" onclick="removeTransportItem(this)">删除</button>
    `;
    transportList.appendChild(newItem);
}

// 移除交通信息项
function removeTransportItem(button) {
    button.parentElement.remove();
}

// 处理发布房源
async function handlePublishProperty(event) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    
    // 收集表单数据
    const formData = {
        title: document.getElementById('property-title').value,
        address: document.getElementById('property-address').value,
        price: parseFloat(document.getElementById('property-price').value),
        deposit: parseFloat(document.getElementById('property-deposit').value),
        rentType: document.getElementById('rent-type').value,
        rentPeriod: document.getElementById('rent-period').value,
        paymentMethod: document.getElementById('payment-method').value,
        description: document.getElementById('property-description').value,
        facilities: [],
        nearbyTransport: [],
        images: uploadedImages,
        independentBathroom: document.getElementById('independent-bathroom').checked,
        independentToilet: document.getElementById('independent-toilet').checked
    };
    
    // 收集设施信息
    const facilityCheckboxes = document.querySelectorAll('input[name="facilities"]:checked');
    facilityCheckboxes.forEach(checkbox => {
        formData.facilities.push(checkbox.value);
    });
    
    // 收集交通信息
    const transportItems = document.querySelectorAll('.transport-item');
    transportItems.forEach(item => {
        const type = item.querySelector('select[name="transport-type"]').value;
        const name = item.querySelector('input[name="transport-name"]').value;
        const distance = item.querySelector('input[name="transport-distance"]').value;
        
        if (name && distance) {
            formData.nearbyTransport.push({ type, name, distance });
        }
    });
    
    // 添加位置信息
    if (currentLocation) {
        formData.location = {
            type: 'Point',
            coordinates: [currentLocation.longitude, currentLocation.latitude]
        };
    }
    
    try {
        const response = await fetch('/api/properties', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('房源发布成功！等待管理员审核。');
            document.getElementById('publish-form').reset();
            uploadedImages = [];
            document.getElementById('image-preview').innerHTML = '';
            showDashboardSection('properties');
        } else {
            alert(data.message || '发布失败');
        }
    } catch (error) {
        console.error('发布房源错误:', error);
        alert('发布失败，请稍后重试');
    }
}

// 加载房源列表
async function loadProperties() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/properties/my-properties', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const properties = await response.json();
            displayProperties(properties);
        }
    } catch (error) {
        console.error('加载房源失败:', error);
    }
}

// 显示房源列表
function displayProperties(properties) {
    const container = document.getElementById('properties-list');
    container.innerHTML = '';
    
    if (properties.length === 0) {
        container.innerHTML = '<p>您还没有发布任何房源</p>';
        return;
    }
    
    properties.forEach(property => {
        const propertyCard = createPropertyCard(property);
        container.appendChild(propertyCard);
    });
}

// 创建房源卡片
function createPropertyCard(property) {
    const card = document.createElement('div');
    card.className = 'property-item';
    
    const statusClass = property.status;
    const statusText = {
        'pending': '待审核',
        'approved': '已发布',
        'rejected': '已拒绝'
    }[property.status] || property.status;
    
    card.innerHTML = `
        <img src="${property.images[0] || '/images/default-house.jpg'}" alt="${property.title}">
        <div class="property-item-content">
            <h3>${property.title}</h3>
            <div class="price">¥${property.price}/月</div>
            <div class="status ${statusClass}">${statusText}</div>
            <p>📍 ${property.location.address}</p>
            <div class="property-item-actions">
                <button class="btn btn-primary" onclick="editProperty('${property._id}')">编辑</button>
                <button class="btn btn-danger" onclick="deleteProperty('${property._id}')">删除</button>
            </div>
        </div>
    `;
    
    return card;
}

// 加载消息
async function loadMessages() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/messages', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const messages = await response.json();
            displayMessages(messages);
        }
    } catch (error) {
        console.error('加载消息失败:', error);
    }
}

// 显示消息列表
function displayMessages(messages) {
    const messagesList = document.getElementById('messages-list');
    messagesList.innerHTML = '';
    
    if (messages.length === 0) {
        messagesList.innerHTML = '<p>暂无消息</p>';
        return;
    }
    
    messages.forEach(message => {
        const messageItem = document.createElement('div');
        messageItem.className = `message-item ${!message.isRead ? 'unread' : ''}`;
        messageItem.innerHTML = `
            <div><strong>${message.sender.username}</strong></div>
            <div>${message.content.substring(0, 50)}...</div>
            <div class="message-time">${new Date(message.createdAt).toLocaleString()}</div>
        `;
        messageItem.onclick = () => showMessageDetail(message);
        messagesList.appendChild(messageItem);
    });
}

// 显示消息详情
function showMessageDetail(message) {
    const detailContainer = document.getElementById('message-detail');
    detailContainer.innerHTML = `
        <h3>与 ${message.sender.username} 的对话</h3>
        <div class="message-content">
            <p><strong>${message.sender.username}:</strong> ${message.content}</p>
            <small>${new Date(message.createdAt).toLocaleString()}</small>
        </div>
        <form class="message-form" onsubmit="sendMessage(event, '${message.sender._id}', '${message.property}')">
            <input type="text" placeholder="输入回复..." required>
            <button type="submit" class="btn btn-primary">发送</button>
        </form>
    `;
    
    // 标记为已读
    markMessageAsRead(message._id);
}

// 发送消息
async function sendMessage(event, receiverId, propertyId) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    const content = event.target.querySelector('input').value;
    
    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                receiver: receiverId,
                property: propertyId,
                content: content
            })
        });
        
        if (response.ok) {
            event.target.reset();
            alert('消息发送成功');
            loadMessages();
        } else {
            alert('发送失败');
        }
    } catch (error) {
        console.error('发送消息错误:', error);
        alert('发送失败，请稍后重试');
    }
}

// 标记消息为已读
async function markMessageAsRead(messageId) {
    try {
        const token = localStorage.getItem('token');
        await fetch(`/api/messages/${messageId}/read`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
    } catch (error) {
        console.error('标记消息已读失败:', error);
    }
}

// 加载公告
async function loadAnnouncements() {
    try {
        const response = await fetch('/api/admin/announcements');
        
        if (response.ok) {
            const announcements = await response.json();
            displayAnnouncements(announcements);
        }
    } catch (error) {
        console.error('加载公告失败:', error);
    }
}

// 显示公告列表
function displayAnnouncements(announcements) {
    const container = document.getElementById('announcements-list');
    container.innerHTML = '';
    
    if (announcements.length === 0) {
        container.innerHTML = '<p>暂无公告</p>';
        return;
    }
    
    announcements.forEach(announcement => {
        const item = document.createElement('div');
        item.className = 'announcement-item';
        item.innerHTML = `
            <h3>${announcement.title}</h3>
            <div class="date">${new Date(announcement.createdAt).toLocaleString()}</div>
            <p>${announcement.content}</p>
        `;
        container.appendChild(item);
    });
}

// 编辑房源
function editProperty(propertyId) {
    // 这里可以实现编辑功能
    alert('编辑功能待实现');
}

// 删除房源
async function deleteProperty(propertyId) {
    if (!confirm('确定要删除这个房源吗？')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/properties/${propertyId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('房源删除成功');
            loadProperties();
        } else {
            alert('删除失败');
        }
    } catch (error) {
        console.error('删除房源错误:', error);
        alert('删除失败，请稍后重试');
    }
}
