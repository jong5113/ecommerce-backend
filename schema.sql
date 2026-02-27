-- 상품 정보 테이블 (크롤링 및 AI 생성 데이터 통합)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_platform VARCHAR(50) NOT NULL, -- 소싱처 (예: 'oliveyoung', 'naver_shopping')
    source_product_id VARCHAR(100),       -- 소싱처 상품 고유 ID
    original_title VARCHAR(255) NOT NULL, -- 원본 상품명
    original_price INTEGER NOT NULL,      -- 원본 매입 가격
    delivery_fee INTEGER DEFAULT 0,       -- 배송비
    original_image_url TEXT,              -- 원본 썸네일/대표 이미지 URL
    
    -- AI 생성 요소 (나노바나나 등)
    ai_generated_title VARCHAR(255),      -- AI를 통해 가공된 판매용 상품명
    ai_generated_images JSONB,            -- AI가 생성한 대표 이미지 3개 배열 URL
    ai_generated_detail TEXT,             -- AI가 생성한 상세페이지 내용(HTML 또는 텍스트)
    
    -- 판매 정보
    calculated_sell_price INTEGER,        -- 계산된 판매가 (매입가+배송비) * 1.24
    target_platform VARCHAR(50),          -- 대상 판매처 (예: 'coupang', 'naver_smartstore')
    target_product_id VARCHAR(100),       -- 판매처 등록 후 발급받은 상품 고유 ID
    status VARCHAR(50) DEFAULT 'pending', -- 상태: pending(대기중), listed(등록됨), rejected(반려됨), deleted(삭제됨)
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 주문 내역 테이블 (주문 수집 및 발주 추적)
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(100) UNIQUE NOT NULL, -- 판매처 주문 번호
    sales_channel VARCHAR(50) NOT NULL,        -- 판매가 발생한 채널 (예: 'coupang', 'naver_smartstore')
    product_id UUID REFERENCES products(id),   -- 주문된 내부 상품 ID
    order_quantity INTEGER DEFAULT 1,          -- 주문 수량
    customer_name VARCHAR(100),                -- 수령인 이름
    customer_phone VARCHAR(50),                -- 수령인 연락처
    shipping_address TEXT,                     -- 배송지 주소
    
    -- 발주 및 송장 상태
    fulfillment_status VARCHAR(50) DEFAULT 'pending', -- 상태: pending(발주대기), ordered(구매완료), shipped(송장입력완료), failed(실패)
    sourcing_channel VARCHAR(50),                     -- 실제 구매(매입)를 진행할 채널 (예: 'oliveyoung', 'naver_shopping')
    sourcing_order_number VARCHAR(100),               -- 소싱 채널에서 구매 완료 후 받은 주문 번호
    tracking_company VARCHAR(100),                    -- 택배사 (송장)
    tracking_number VARCHAR(100),                     -- 송장 번호
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- AI 이미지/상세페이지용 프롬프트 관리 테이블
CREATE TABLE prompts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prompt_type VARCHAR(50) NOT NULL, -- 프롬프트 유형 (예: 'image_generation', 'detail_page')
    title VARCHAR(100) NOT NULL,      -- 관리용 제목
    content TEXT NOT NULL,            -- 프롬프트 본문 (변수 사용 가능 치환 형태 고려)
    is_active BOOLEAN DEFAULT true,   -- 활성화 여부
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 업데이트 시 updated_at 자동 변경 트리거 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

-- 각 테이블에 트리거 적용
CREATE TRIGGER update_products_modtime BEFORE UPDATE ON products FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_orders_modtime BEFORE UPDATE ON orders FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_prompts_modtime BEFORE UPDATE ON prompts FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 테이블 기본 행 수준 보안(RLS) 설정 (보안이 필요할 경우를 대비하여 우선 비활성화로 둡니다. 필요시 주석 해제)
-- ALTER TABLE products ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
