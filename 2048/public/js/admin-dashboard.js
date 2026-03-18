// 管理员仪表板 JavaScript
let currentProperty = null;
let currentAnnouncement = null;
let currentPage = 1;
let currentFilter = 'pending';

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
    if (userData.role !== 'admin') {
        alert('您不是管理员用户');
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
        case 'users':
            loadUsers();
            break;
        case 'properties':
            loadProperties();
            break;
        case 'announcements':
            loadAnnouncements();
            break;
    }
}

// 设置事件监听器
function setupEventListeners() {
    // 公告表单
    const announcementForm = document.getElementById('announcement-form');
    if (announcementForm) {
        announcementForm.addEventListener('submit', handleAnnouncementSubmit);
    }
}

// 加载仪表板数据
async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        
        // 获取统计数据
        const statsResponse = await fetch('/api/admin/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (statsResponse.ok) {
            const stats = await statsResponse.json();
            document.getElementById('total-users').textContent = stats.totalUsers || 0;
            document.getElementById('landlord-count').textContent = stats.landlordCount || 0;
            document.getElementById('tenant-count').textContent = stats.tenantCount || 0;
            document.getElementById('pending-properties').textContent = stats.pendingProperties || 0;
        }
    } catch (error) {
        console.error('加载仪表板数据失败:', error);
    }
}

// 加载用户列表
async function loadUsers(page = 1) {
    try {
        const token = localStorage.getItem('token');
        const search = document.getElementById('user-search').value;
        const role = document.getElementById('user-role-filter').value;
        
        const params = new URLSearchParams({
            page: page,
            limit: 10
        });
        
        if (search) params.append('search', search);
        if (role) params.append('role', role);
        
        const response = await fetch(`/api/admin/users?${params}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayUsers(data.users);
            displayPagination(data.pagination, 'users-pagination');
        }
    } catch (error) {
        console.error('加载用户失败:', error);
    }
}

// 显示用户列表
function displayUsers(users) {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = '';
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">暂无用户</td></tr>';
        return;
    }
    
    users.forEach(user => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${user.username}</td>
            <td>${user.email}</td>
            <td><span class="role-badge ${user.role}">${getRoleText(user.role)}</span></td>
            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
            <td><span class="status-badge ${user.isVerified ? 'verified' : 'unverified'}">${user.isVerified ? '已认证' : '未认证'}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-primary" onclick="viewUser('${user._id}')">查看</button>
                    <button class="btn btn-sm ${user.isVerified ? 'btn-warning' : 'btn-success'}" onclick="toggleUserVerification('${user._id}', ${user.isVerified})">
                        ${user.isVerified ? '取消认证' : '认证'}
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteUser('${user._id}')">删除</button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// 搜索用户
function searchUsers() {
    currentPage = 1;
    loadUsers(currentPage);
}

// 获取角色文本
function getRoleText(role) {
    const roles = {
        'admin': '管理员',
        'landlord': '房东',
        'tenant': '租客'
    };
    return roles[role] || role;
}

// 查看用户详情
function viewUser(userId) {
    // 这里可以实现查看用户详情的功能
    alert('查看用户详情功能待实现');
}

// 切换用户认证状态
async function toggleUserVerification(userId, currentStatus) {
    const action = currentStatus ? '取消认证' : '认证';
    
    if (!confirm(`确定要${action}该用户吗？`)) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/users/${userId}/verify`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert(`${action}成功`);
            loadUsers(currentPage);
        } else {
            alert(`${action}失败`);
        }
    } catch (error) {
        console.error(`${action}用户失败:`, error);
        alert(`${action}失败，请稍后重试`);
    }
}

// 删除用户
async function deleteUser(userId) {
    if (!confirm('确定要删除该用户吗？此操作不可恢复！')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('用户删除成功');
            loadUsers(currentPage);
        } else {
            alert('删除失败');
        }
    } catch (error) {
        console.error('删除用户失败:', error);
        alert('删除失败，请稍后重试');
    }
}

// 加载房源列表
async function loadProperties() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/properties?status=${currentFilter}`, {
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

// 筛选房源
function filterProperties(status) {
    currentFilter = status;
    
    // 更新标签状态
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    loadProperties();
}

// 显示房源列表
function displayProperties(properties) {
    const container = document.getElementById('properties-list');
    container.innerHTML = '';
    
    if (properties.length === 0) {
        container.innerHTML = '<p>暂无房源</p>';
        return;
    }
    
    properties.forEach(property => {
        const propertyItem = createPropertyReviewItem(property);
        container.appendChild(propertyItem);
    });
}

// 创建房源审核项
function createPropertyReviewItem(property) {
    const item = document.createElement('div');
    item.className = 'property-review-item';
    
    const statusClass = `status-${property.status}`;
    const statusText = {
        'pending': '待审核',
        'approved': '已通过',
        'rejected': '已拒绝'
    }[property.status] || property.status;
    
    const facilities = property.facilities.map(f => {
        const names = {
            'washingMachine': '洗衣机',
            'refrigerator': '冰箱',
            'airConditioner': '空调',
            'naturalGas': '天然气',
            'broadband': '宽带'
        };
        return names[f] || f;
    }).join(', ');
    
    item.innerHTML = `
        <div class="property-review-header">
            <h3 class="property-review-title">${property.title}</h3>
            <span class="property-review-status ${statusClass}">${statusText}</span>
        </div>
        <div class="property-review-info">
            <div class="property-review-info-item">
                <span class="label">房东:</span>
                <span class="value">${property.landlord.username}</span>
            </div>
            <div class="property-review-info-item">
                <span class="label">价格:</span>
                <span class="value">¥${property.price}/月</span>
            </div>
            <div class="property-review-info-item">
                <span class="label">地址:</span>
                <span class="value">${property.location.address}</span>
            </div>
            <div class="property-review-info-item">
                <span class="label">类型:</span>
                <span class="value">${property.rentType === 'entire' ? '整租' : '合租'}</span>
            </div>
        </div>
        <div class="property-review-info">
            <div class="property-review-info-item">
                <span class="label">设施:</span>
                <span class="value">${facilities || '无'}</span>
            </div>
        </div>
        ${property.images && property.images.length > 0 ? `
            <div class="property-review-images">
                ${property.images.slice(0, 4).map(img => `
                    <div class="property-review-image">
                        <img src="${img}" alt="房源图片">
                    </div>
                `).join('')}
                ${property.images.length > 4 ? `<div class="property-review-image">+${property.images.length - 4}</div>` : ''}
            </div>
        ` : ''}
        <div class="property-review-description">
            <strong>描述:</strong> ${property.description || '无描述'}
        </div>
        ${property.status === 'pending' ? `
            <div class="property-review-actions">
                <button class="btn btn-primary" onclick="reviewProperty('${property._id}')">审核</button>
            </div>
        ` : ''}
    `;
    
    return item;
}

// 审核房源
function reviewProperty(propertyId) {
    // 加载房源详情
    loadPropertyDetail(propertyId);
}

// 加载房源详情
async function loadPropertyDetail(propertyId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/properties/${propertyId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const property = await response.json();
            currentProperty = property;
            showPropertyReviewModal(property);
        }
    } catch (error) {
        console.error('加载房源详情失败:', error);
    }
}

// 显示房源审核弹窗
function showPropertyReviewModal(property) {
    const content = document.getElementById('property-review-content');
    
    const facilities = property.facilities.map(f => {
        const names = {
            'washingMachine': '洗衣机',
            'refrigerator': '冰箱',
            'airConditioner': '空调',
            'naturalGas': '天然气',
            'broadband': '宽带'
        };
        return names[f] || f;
    }).join(', ');
    
    content.innerHTML = `
        <div class="property-review-detail">
            <h4>基本信息</h4>
            <div class="property-review-info">
                <div class="property-review-info-item">
                    <span class="label">标题:</span>
                    <span class="value">${property.title}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">房东:</span>
                    <span class="value">${property.landlord.username}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">价格:</span>
                    <span class="value">¥${property.price}/月</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">押金:</span>
                    <span class="value">¥${property.deposit}</span>
                </div>
            </div>
            
            <h4>位置信息</h4>
            <div class="property-review-info">
                <div class="property-review-info-item">
                    <span class="label">地址:</span>
                    <span class="value">${property.location.address}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">坐标:</span>
                    <span class="value">${property.location.coordinates[1]}, ${property.location.coordinates[0]}</span>
                </div>
            </div>
            
            <h4>房源详情</h4>
            <div class="property-review-info">
                <div class="property-review-info-item">
                    <span class="label">类型:</span>
                    <span class="value">${property.rentType === 'entire' ? '整租' : '合租'}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">租期:</span>
                    <span class="value">${property.rentPeriod === 'short' ? '短租' : '长租'}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">付款方式:</span>
                    <span class="value">${getPaymentMethodText(property.paymentMethod)}</span>
                </div>
                <div class="property-review-info-item">
                    <span class="label">设施:</span>
                    <span class="value">${facilities || '无'}</span>
                </div>
            </div>
            
            ${property.description ? `
                <h4>描述</h4>
                <p>${property.description}</p>
            ` : ''}
            
            ${property.images && property.images.length > 0 ? `
                <h4>图片</h4>
                <div class="property-review-images">
                    ${property.images.map(img => `
                        <div class="property-review-image">
                            <img src="${img}" alt="房源图片">
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('property-review-modal').classList.remove('hidden');
}

// 关闭房源审核弹窗
function closePropertyModal() {
    document.getElementById('property-review-modal').classList.add('hidden');
    currentProperty = null;
}

// 通过房源
async function approveProperty() {
    if (!currentProperty) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/properties/${currentProperty._id}/approve`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('房源已通过审核');
            closePropertyModal();
            loadProperties();
        } else {
            alert('审核失败');
        }
    } catch (error) {
        console.error('审核房源失败:', error);
        alert('审核失败，请稍后重试');
    }
}

// 拒绝房源
async function rejectProperty() {
    if (!currentProperty) return;
    
    const reason = prompt('请输入拒绝原因:');
    if (!reason) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/properties/${currentProperty._id}/reject`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ reason })
        });
        
        if (response.ok) {
            alert('房源已拒绝');
            closePropertyModal();
            loadProperties();
        } else {
            alert('操作失败');
        }
    } catch (error) {
        console.error('拒绝房源失败:', error);
        alert('操作失败，请稍后重试');
    }
}

// 加载公告列表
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
        const item = createAnnouncementItem(announcement);
        container.appendChild(item);
    });
}

// 创建公告项
function createAnnouncementItem(announcement) {
    const item = document.createElement('div');
    item.className = 'announcement-item';
    
    item.innerHTML = `
        <div class="announcement-header">
            <h3 class="announcement-title">${announcement.title}</h3>
            <div class="announcement-date">${new Date(announcement.createdAt).toLocaleString()}</div>
        </div>
        <div class="announcement-content">${announcement.content}</div>
        <div class="announcement-actions">
            <button class="btn btn-sm btn-primary" onclick="editAnnouncement('${announcement._id}')">编辑</button>
            <button class="btn btn-sm btn-danger" onclick="deleteAnnouncement('${announcement._id}')">删除</button>
        </div>
    `;
    
    return item;
}

// 打开公告弹窗
function openAnnouncementModal(announcement = null) {
    currentAnnouncement = announcement;
    
    const modal = document.getElementById('announcement-modal');
    const title = document.getElementById('announcement-modal-title');
    const titleInput = document.getElementById('announcement-title');
    const contentInput = document.getElementById('announcement-content');
    
    if (announcement) {
        title.textContent = '编辑公告';
        titleInput.value = announcement.title;
        contentInput.value = announcement.content;
    } else {
        title.textContent = '发布公告';
        titleInput.value = '';
        contentInput.value = '';
    }
    
    modal.classList.remove('hidden');
}

// 关闭公告弹窗
function closeAnnouncementModal() {
    document.getElementById('announcement-modal').classList.add('hidden');
    currentAnnouncement = null;
}

// 处理公告提交
async function handleAnnouncementSubmit(event) {
    event.preventDefault();
    
    const title = document.getElementById('announcement-title').value;
    const content = document.getElementById('announcement-content').value;
    
    if (!title.trim() || !content.trim()) {
        alert('请填写完整信息');
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const url = currentAnnouncement ? 
            `/api/admin/announcements/${currentAnnouncement._id}` : 
            '/api/admin/announcements';
        const method = currentAnnouncement ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ title, content })
        });
        
        if (response.ok) {
            alert(currentAnnouncement ? '公告更新成功' : '公告发布成功');
            closeAnnouncementModal();
            loadAnnouncements();
        } else {
            alert('操作失败');
        }
    } catch (error) {
        console.error('发布公告失败:', error);
        alert('操作失败，请稍后重试');
    }
}

// 编辑公告
function editAnnouncement(announcementId) {
    // 加载公告详情并打开编辑弹窗
    fetch(`/api/admin/announcements/${announcementId}`)
        .then(response => response.json())
        .then(announcement => {
            openAnnouncementModal(announcement);
        })
        .catch(error => {
            console.error('加载公告详情失败:', error);
        });
}

// 删除公告
async function deleteAnnouncement(announcementId) {
    if (!confirm('确定要删除该公告吗？')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/announcements/${announcementId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('公告删除成功');
            loadAnnouncements();
        } else {
            alert('删除失败');
        }
    } catch (error) {
        console.error('删除公告失败:', error);
        alert('删除失败，请稍后重试');
    }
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

// 显示分页
function displayPagination(pagination, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    if (!pagination || pagination.totalPages <= 1) return;
    
    // 上一页
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '上一页';
    prevBtn.disabled = pagination.currentPage <= 1;
    prevBtn.onclick = () => {
        if (pagination.currentPage > 1) {
            currentPage = pagination.currentPage - 1;
            loadUsers(currentPage);
        }
    };
    container.appendChild(prevBtn);
    
    // 页码
    for (let i = 1; i <= pagination.totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = i === pagination.currentPage ? 'active' : '';
        pageBtn.onclick = () => {
            currentPage = i;
            loadUsers(currentPage);
        };
        container.appendChild(pageBtn);
    }
    
    // 下一页
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '下一页';
    nextBtn.disabled = pagination.currentPage >= pagination.totalPages;
    nextBtn.onclick = () => {
        if (pagination.currentPage < pagination.totalPages) {
            currentPage = pagination.currentPage + 1;
            loadUsers(currentPage);
        }
    };
    container.appendChild(nextBtn);
}
