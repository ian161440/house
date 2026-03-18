-- 小鱼租房系统 Supabase 数据库表结构

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 用户表
CREATE TABLE users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'landlord', 'tenant')),
    phone VARCHAR(20),
    avatar TEXT,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 房源表
CREATE TABLE properties (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    location GEOGRAPHY(POINT, 4326),
    price DECIMAL(10,2) NOT NULL,
    deposit DECIMAL(10,2) NOT NULL,
    rent_type VARCHAR(20) NOT NULL CHECK (rent_type IN ('entire', 'shared')),
    rent_period VARCHAR(20) NOT NULL CHECK (rent_period IN ('short', 'long')),
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('monthly', 'quarterly', 'yearly')),
    facilities TEXT[],
    nearby_transport JSONB,
    independent_bathroom BOOLEAN DEFAULT false,
    independent_toilet BOOLEAN DEFAULT false,
    description TEXT,
    images TEXT[],
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reject_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 消息表
CREATE TABLE messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 公告表
CREATE TABLE announcements (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    admin_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

CREATE INDEX idx_properties_landlord_id ON properties(landlord_id);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_price ON properties(price);
CREATE INDEX idx_properties_location ON properties USING GIST (location);
CREATE INDEX idx_properties_rent_type ON properties(rent_type);
CREATE INDEX idx_properties_rent_period ON properties(rent_period);

CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX idx_messages_property_id ON messages(property_id);
CREATE INDEX idx_messages_is_read ON messages(is_read);
CREATE INDEX idx_messages_created_at ON messages(created_at);

CREATE INDEX idx_announcements_admin_id ON announcements(admin_id);
CREATE INDEX idx_announcements_created_at ON announcements(created_at);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表添加更新时间触发器
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) 策略

-- 启用 RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- 用户表 RLS 策略
CREATE POLICY "用户可以查看自己的信息" ON users
    FOR SELECT USING (auth.uid()::text = id::text);

CREATE POLICY "用户可以更新自己的信息" ON users
    FOR UPDATE USING (auth.uid()::text = id::text);

-- 房源表 RLS 策略
CREATE POLICY "所有人可以查看已审核的房源" ON properties
    FOR SELECT USING (status = 'approved');

CREATE POLICY "房东可以查看自己的所有房源" ON properties
    FOR SELECT USING (auth.uid()::text = landlord_id::text);

CREATE POLICY "房东可以创建房源" ON properties
    FOR INSERT WITH CHECK (auth.uid()::text = landlord_id::text);

CREATE POLICY "房东可以更新自己的房源" ON properties
    FOR UPDATE USING (auth.uid()::text = landlord_id::text);

CREATE POLICY "房东可以删除自己的房源" ON properties
    FOR DELETE USING (auth.uid()::text = landlord_id::text);

-- 消息表 RLS 策略
CREATE POLICY "用户可以查看发送或接收的消息" ON messages
    FOR SELECT USING (auth.uid()::text = sender_id::text OR auth.uid()::text = receiver_id::text);

CREATE POLICY "用户可以发送消息" ON messages
    FOR INSERT WITH CHECK (auth.uid()::text = sender_id::text);

CREATE POLICY "用户可以更新接收的消息状态" ON messages
    FOR UPDATE USING (auth.uid()::text = receiver_id::text);

-- 公告表 RLS 策略
CREATE POLICY "所有人都可以查看公告" ON announcements
    FOR SELECT USING (true);

CREATE POLICY "管理员可以创建公告" ON announcements
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "管理员可以更新公告" ON announcements
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "管理员可以删除公告" ON announcements
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

-- 创建默认管理员用户（密码需要在应用中设置）
INSERT INTO users (username, email, password, role, is_verified) 
VALUES ('admin', 'admin@xiaoyu.com', '$2a$10$placeholder.hash.here', 'admin', true)
ON CONFLICT (email) DO NOTHING;
