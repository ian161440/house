// 页面切换功能
function showPage(pageId) {
    // 隐藏所有页面
    const sections = document.querySelectorAll('main section');
    sections.forEach(section => section.classList.add('hidden'));
    
    // 显示目标页面
    const targetSection = document.getElementById(pageId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }
    
    // 更新导航栏活动状态
    updateNavigation(pageId);
}

function updateNavigation(activePage) {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => link.classList.remove('active'));
    
    // 根据页面ID设置活动导航
    const pageToNavMap = {
        'home': 'home',
        'search': 'search',
        'login': 'login',
        'register': 'register',
        'landlord-register': 'register'
    };
    
    const activeNav = pageToNavMap[activePage];
    if (activeNav) {
        const activeLink = document.querySelector(`[href="#${activeNav}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }
}

// 用户认证相关功能
document.addEventListener('DOMContentLoaded', function() {
    // 登录表单处理
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('login-username').value;
            const password = document.getElementById('login-password').value;
            const role = document.getElementById('login-role').value;
            
            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password, role })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    
                    // 根据用户类型跳转到相应页面
                    if (role === 'landlord') {
                        window.location.href = '/landlord-dashboard.html';
                    } else if (role === 'tenant') {
                        // 租客登录后跳转到首页的搜索页面
                        window.location.href = '/index.html#search';
                    } else if (role === 'admin') {
                        window.location.href = '/admin-dashboard.html';
                    }
                } else {
                    alert(data.message || '登录失败');
                }
            } catch (error) {
                console.error('登录错误:', error);
                alert('登录失败，请稍后重试');
            }
        });
    }
    
    // 注册表单处理
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('register-username').value;
            const password = document.getElementById('register-password').value;
            const email = document.getElementById('register-email').value;
            const emailCode = document.getElementById('email-code').value;
            const role = document.getElementById('register-role').value;
            
            try {
                const response = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password, email, emailCode, role })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    alert('注册成功！请登录');
                    showPage('login');
                } else {
                    alert(data.message || '注册失败');
                }
            } catch (error) {
                console.error('注册错误:', error);
                alert('注册失败，请稍后重试');
            }
        });
    }
});

// 发送邮箱验证码
async function sendEmailCode() {
    const email = document.getElementById('register-email').value;
    
    if (!email) {
        alert('请先输入邮箱');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/send-verification', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('验证码已发送到您的邮箱');
        } else {
            alert(data.message || '发送失败');
        }
    } catch (error) {
        console.error('发送验证码错误:', error);
        alert('发送失败，请稍后重试');
    }
}

// 搜索房源功能
async function searchProperties() {
    const location = document.getElementById('search-location').value;
    const distance = document.getElementById('distance-range').value;
    const minPrice = document.getElementById('min-price').value;
    const maxPrice = document.getElementById('max-price').value;
    const rentType = document.getElementById('rent-type').value;
    const rentPeriod = document.getElementById('rent-period').value;
    
    const searchParams = new URLSearchParams();
    if (location) searchParams.append('location', location);
    if (distance) searchParams.append('distance', distance);
    if (minPrice) searchParams.append('minPrice', minPrice);
    if (maxPrice) searchParams.append('maxPrice', maxPrice);
    if (rentType) searchParams.append('rentType', rentType);
    if (rentPeriod) searchParams.append('rentPeriod', rentPeriod);
    
    try {
        const response = await fetch(`/api/properties/search?${searchParams}`);
        const properties = await response.json();
        
        displaySearchResults(properties);
    } catch (error) {
        console.error('搜索错误:', error);
        alert('搜索失败，请稍后重试');
    }
}

// 显示搜索结果
function displaySearchResults(properties) {
    const resultsContainer = document.getElementById('search-results');
    resultsContainer.innerHTML = '';
    
    if (properties.length === 0) {
        resultsContainer.innerHTML = '<p>没有找到符合条件的房源</p>';
        return;
    }
    
    properties.forEach(property => {
        const propertyCard = createPropertyCard(property);
        resultsContainer.appendChild(propertyCard);
    });
}

// 创建房源卡片
function createPropertyCard(property) {
    const card = document.createElement('div');
    card.className = 'property-card';
    
    const facilities = property.facilities ? property.facilities.map(facility => {
        const facilityNames = {
            'washingMachine': '洗衣机',
            'refrigerator': '冰箱',
            'airConditioner': '空调',
            'naturalGas': '天然气',
            'broadband': '宽带',
            '空调': '空调',
            '洗衣机': '洗衣机',
            '冰箱': '冰箱',
            '热水器': '热水器',
            'WiFi': 'WiFi'
        };
        return `<span class="facility-tag">${facilityNames[facility] || facility}</span>`;
    }).join('') : '';
    
    const transportInfo = property.nearby_transport ? 
        `🚇 ${property.nearby_transport.subway || ''} ${property.nearby_transport.bus || ''}` : '';
    
    card.innerHTML = `
        <img src="/images/default-house.jpg" alt="${property.title}" class="property-image">
        <div class="property-info">
            <h3 class="property-title">${property.title}</h3>
            <div class="property-price">¥${property.price}/月</div>
            <div class="property-location">📍 ${property.address}</div>
            <div class="property-transport">${transportInfo}</div>
            <div class="property-facilities">${facilities}</div>
            <div class="property-actions">
                <button class="btn btn-primary" onclick="viewProperty('${property.id}')">查看详情</button>
            </div>
        </div>
    `;
    
    return card;
}

// 查看房源详情
function viewProperty(propertyId) {
    window.location.href = `/property-detail.html?id=${propertyId}`;
}

// 联系房东
function contactLandlord(landlordId) {
    // 检查用户是否登录
    const token = localStorage.getItem('token');
    if (!token) {
        alert('请先登录');
        showPage('login');
        return;
    }
    
    // 跳转到消息页面
    window.location.href = `/messages.html?landlord=${landlordId}`;
}

// 获取用户位置
function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude, longitude } = position.coords;
                console.log('用户位置:', latitude, longitude);
                return { latitude, longitude };
            },
            error => {
                console.error('获取位置失败:', error);
                alert('无法获取您的位置，请手动输入地址');
                return null;
            }
        );
    } else {
        alert('您的浏览器不支持地理位置功能');
        return null;
    }
}

// 检查用户登录状态
function checkAuthStatus() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        return JSON.parse(user);
    }
    return null;
}

// 退出登录
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
}
