const http = require('http');
const url = require('url');

// 简单的 HTTP 服务器来测试
const server = http.createServer((req, res) => {
    console.log('请求:', req.method, req.url);
    
    // 设置 CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    const parsedUrl = url.parse(req.url, true);
    
    if (req.method === 'GET' && parsedUrl.pathname === '/') {
        res.writeHead(200, {'Content-Type': 'text/html'});
        res.end(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>小鱼租房测试</title>
            </head>
            <body>
                <h1>🏠 小鱼租房系统测试</h1>
                <p>服务器运行正常！</p>
                <h2>测试登录</h2>
                <form id="loginForm">
                    <input type="text" id="username" placeholder="用户名" value="admin" required><br><br>
                    <input type="password" id="password" placeholder="密码" value="123456" required><br><br>
                    <select id="role">
                        <option value="admin">管理员</option>
                        <option value="landlord">房东</option>
                        <option value="tenant">租客</option>
                    </select><br><br>
                    <button type="submit">登录</button>
                </form>
                <div id="result"></div>
                
                <script>
                document.getElementById('loginForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const username = document.getElementById('username').value;
                    const password = document.getElementById('password').value;
                    const role = document.getElementById('role').value;
                    
                    try {
                        const response = await fetch('/api/test-login', {
                            method: 'POST',
                            headers: {'Content-Type': 'application/json'},
                            body: JSON.stringify({username, password, role})
                        });
                        const data = await response.json();
                        document.getElementById('result').innerHTML = 
                            '<h3>结果:</h3><pre>' + JSON.stringify(data, null, 2) + '</pre>';
                    } catch (error) {
                        document.getElementById('result').innerHTML = 
                            '<h3>错误:</h3><pre>' + error.message + '</pre>';
                    }
                });
                </script>
            </body>
            </html>
        `);
    }
    else if (req.method === 'POST' && parsedUrl.pathname === '/api/test-login') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const { username, password, role } = JSON.parse(body);
                console.log('登录请求:', { username, role });
                
                // 模拟登录验证
                const validUsers = [
                    { username: 'admin', password: '123456', role: 'admin' },
                    { username: 'landlord1', password: '123456', role: 'landlord' },
                    { username: 'tenant1', password: '123456', role: 'tenant' }
                ];
                
                const user = validUsers.find(u => 
                    u.username === username && 
                    u.password === password && 
                    u.role === role
                );
                
                if (user) {
                    res.writeHead(200, {'Content-Type': 'application/json'});
                    res.end(JSON.stringify({
                        success: true,
                        message: '登录成功！',
                        user: { username: user.username, role: user.role }
                    }));
                } else {
                    res.writeHead(400, {'Content-Type': 'application/json'});
                    res.end(JSON.stringify({
                        success: false,
                        message: '用户名、密码或角色错误'
                    }));
                }
            } catch (error) {
                res.writeHead(500, {'Content-Type': 'application/json'});
                res.end(JSON.stringify({
                    success: false,
                    message: '服务器错误: ' + error.message
                }));
            }
        });
    }
    else {
        res.writeHead(404, {'Content-Type': 'application/json'});
        res.end(JSON.stringify({ message: '页面不存在' }));
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log('🚀 简化测试服务器运行在端口', PORT);
    console.log('📱 访问地址: http://localhost:' + PORT);
    console.log('🧪 这是一个简化版本，用于测试基本功能');
});

console.log('正在启动服务器...');
