// 房源详情页 JavaScript
let currentProperty = null;
let currentLandlord = null;

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    loadPropertyDetail();
    setupEventListeners();
    updateAuthUI();
});

// 设置事件监听器
function setupEventListeners() {
    // 消息表单
    const messageForm = document.getElementById('message-form');
    if (messageForm) {
        messageForm.addEventListener('submit', handleSendMessage);
    }
}

// 更新认证UI
function updateAuthUI() {
    const token = localStorage.getItem('token');
    const loginLink = document.getElementById('login-link');
    
    if (token) {
        const user = JSON.parse(localStorage.getItem('user'));
        loginLink.textContent = user.username;
        loginLink.href = '#';
        loginLink.onclick = () => {
            if (user.role === 'tenant') {
                window.location.href = '/tenant-dashboard.html';
            } else if (user.role === 'landlord') {
                window.location.href = '/landlord-dashboard.html';
            } else if (user.role === 'admin') {
                window.location.href = '/admin-dashboard.html';
            }
        };
    } else {
        loginLink.textContent = '登录';
        loginLink.href = 'index.html#login';
    }
}

// 加载房源详情
async function loadPropertyDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const propertyId = urlParams.get('id');
    
    if (!propertyId) {
        alert('无效的房源ID');
        window.location.href = 'index.html';
        return;
    }
    
    try {
        const response = await fetch(`/api/properties/${propertyId}`);
        
        if (response.ok) {
            const property = await response.json();
            currentProperty = property;
            displayPropertyDetail(property);
            // 直接使用房源中的房东信息
            currentLandlord = property.landlord;
            displayLandlordInfo(property.landlord);
        } else {
            alert('房源不存在');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('加载房源详情失败:', error);
        alert('加载失败，请稍后重试');
    }
}

// 显示房源详情
function displayPropertyDetail(property) {
    // 基本信息
    document.getElementById('property-title').textContent = property.title;
    document.getElementById('property-price').textContent = `¥${property.price}`;
    document.getElementById('property-address').textContent = property.location.address;
    document.getElementById('property-deposit').textContent = `¥${property.deposit}`;
    document.getElementById('property-rent-type').textContent = getRentTypeText(property.rentType);
    document.getElementById('property-rent-period').textContent = getRentPeriodText(property.rentPeriod);
    document.getElementById('property-payment-method').textContent = getPaymentMethodText(property.paymentMethod);
    document.getElementById('property-description').textContent = property.description || '暂无描述';
    
    // 显示图片
    displayPropertyImages(property.images);
    
    // 显示设施
    displayFacilities(property.facilities);
    
    // 显示交通信息
    displayTransport(property.nearbyTransport);
    
    // 地图地址
    document.getElementById('map-address').textContent = property.location.address;
}

// 显示房源图片
function displayPropertyImages(images) {
    const mainImage = document.getElementById('main-image');
    const thumbnails = document.getElementById('image-thumbnails');
    
    if (images && images.length > 0) {
        // 设置主图
        mainImage.src = images[0];
        
        // 生成缩略图
        thumbnails.innerHTML = '';
        images.forEach((image, index) => {
            const thumbnail = document.createElement('div');
            thumbnail.className = `thumbnail ${index === 0 ? 'active' : ''}`;
            thumbnail.innerHTML = `<img src="${image}" alt="房源图片${index + 1}">`;
            thumbnail.onclick = () => {
                mainImage.src = image;
                document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active'));
                thumbnail.classList.add('active');
            };
            thumbnails.appendChild(thumbnail);
        });
    } else {
        mainImage.src = '/images/default-house.jpg';
        thumbnails.innerHTML = '';
    }
}

// 显示设施信息
function displayFacilities(facilities) {
    const facilitiesList = document.getElementById('facilities-list');
    facilitiesList.innerHTML = '';
    
    if (!facilities || facilities.length === 0) {
        facilitiesList.innerHTML = '<p>暂无设施信息</p>';
        return;
    }
    
    const facilityIcons = {
        'washingMachine': '🌊',
        'refrigerator': '❄️',
        'airConditioner': '❄️',
        'naturalGas': '🔥',
        'broadband': '🌐'
    };
    
    const facilityNames = {
        'washingMachine': '洗衣机',
        'refrigerator': '冰箱',
        'airConditioner': '空调',
        'naturalGas': '天然气',
        'broadband': '宽带'
    };
    
    facilities.forEach(facility => {
        const item = document.createElement('div');
        item.className = 'facility-item';
        item.innerHTML = `
            <span class="icon">${facilityIcons[facility] || '🏠'}</span>
            <span>${facilityNames[facility] || facility}</span>
        `;
        facilitiesList.appendChild(item);
    });
}

// 显示交通信息
function displayTransport(transport) {
    const transportList = document.getElementById('transport-list');
    transportList.innerHTML = '';
    
    if (!transport || transport.length === 0) {
        transportList.innerHTML = '<p>暂无交通信息</p>';
        return;
    }
    
    transport.forEach(item => {
        const transportItem = document.createElement('div');
        transportItem.className = 'transport-item';
        const icon = item.type === 'subway' ? '🚇' : '🚌';
        transportItem.innerHTML = `
            <span class="icon">${icon}</span>
            <span>${item.name} (${item.distance})</span>
        `;
        transportList.appendChild(transportItem);
    });
}

// 加载房东信息
async function loadLandlordInfo(landlordId) {
    try {
        const response = await fetch(`/api/users/${landlordId}`);
        
        if (response.ok) {
            const landlord = await response.json();
            currentLandlord = landlord;
            displayLandlordInfo(landlord);
        }
    } catch (error) {
        console.error('加载房东信息失败:', error);
    }
}

// 显示房东信息
function displayLandlordInfo(landlord) {
    document.getElementById('landlord-name').textContent = landlord.username;
    
    if (landlord.avatar) {
        document.getElementById('landlord-avatar').src = landlord.avatar;
    }
}

// 获取租房类型文本
function getRentTypeText(type) {
    const types = {
        'entire': '整租',
        'shared': '合租'
    };
    return types[type] || type;
}

// 获取租期文本
function getRentPeriodText(period) {
    const periods = {
        'short': '短租',
        'long': '长租'
    };
    return periods[period] || period;
}

// 获取付款方式文本
function getPaymentMethodText(method) {
    const methods = {
        'monthly': '月付',
        'quarterly': '季付',
        'yearly': '年付'
    };
    return methods[method] || method;
}

// 打开发送消息对话框
function openMessageDialog() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        alert('请先登录');
        window.location.href = 'index.html#login';
        return;
    }
    
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (user.role !== 'tenant') {
        alert('只有租客可以发送消息');
        return;
    }
    
    // 如果 currentLandlord 为空，使用模拟数据
    if (!currentLandlord) {
        currentLandlord = {
            username: 'landlord1',
            phone: '13800138000',
            email: 'landlord1@xiaoyu.com'
        };
    }
    
    // 填充对话框内容
    document.getElementById('message-recipient').value = currentLandlord.username;
    document.getElementById('message-content').value = '';
    
    // 显示对话框
    document.getElementById('message-modal').classList.remove('hidden');
}

// 关闭发送消息对话框
function closeMessageDialog() {
    document.getElementById('message-modal').classList.add('hidden');
    document.getElementById('message-content').value = '';
}

// 处理发送消息表单
async function handleSendMessage(event) {
    event.preventDefault();
    
    const content = document.getElementById('message-content').value;
    const recipient = document.getElementById('message-recipient').value;
    
    if (!content.trim()) {
        alert('请输入消息内容');
        return;
    }
    
    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify({
                content: content,
                receiver_id: currentLandlord.id || currentLandlord.username,
                property_id: currentProperty.id
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('消息发送成功！');
            closeMessageDialog();
        } else {
            alert(result.message || '发送失败，请稍后重试');
        }
    } catch (error) {
        console.error('发送消息失败:', error);
        alert('发送失败，请稍后重试');
    }
}

// 发送消息
function sendMessage() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        alert('请先登录');
        window.location.href = 'index.html#login';
        return;
    }
    
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (user.role !== 'tenant') {
        alert('只有租客可以发送消息');
        return;
    }
    
    // 只有用户明确点击发送消息时才打开弹窗
    openMessageModal();
}

// 打开消息弹窗
function openMessageModal() {
    document.getElementById('message-modal').classList.remove('hidden');
}

// 关闭消息弹窗
function closeMessageModal() {
    document.getElementById('message-modal').classList.add('hidden');
    document.getElementById('message-content').value = '';
}

// 处理发送消息
async function handleSendMessage(event) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    const content = document.getElementById('message-content').value;
    
    if (!content.trim()) {
        alert('请输入消息内容');
        return;
    }
    
    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                receiver: currentProperty.landlord,
                property: currentProperty._id,
                content: content
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('消息发送成功');
            closeMessageModal();
        } else {
            alert(data.message || '发送失败');
        }
    } catch (error) {
        console.error('发送消息错误:', error);
        alert('发送失败，请稍后重试');
    }
}

// 点击弹窗外部关闭
document.addEventListener('click', function(event) {
    const modal = document.getElementById('message-modal');
    if (event.target === modal) {
        closeMessageModal();
    }
});
