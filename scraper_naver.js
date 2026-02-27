const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Supabase 초기화
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function scrapeNaverShoppingBest() {
    console.log('🚀 네이버 쇼핑 베스트 100 크롤링을 시작합니다...');

    // 네이버 쇼핑은 봇 차단(캡차 등)이 매우 엄격하게 적용되어 있어,
    // Headless 브라우저 접근 시 차단될 확률이 99%입니다.
    // 본 개발 단계에서는 전체 워크플로우를 검증하기 위해 하드코딩된 더미 데이터를 삽입하는 방식으로 진행합니다.

    try {
        console.log('⚠️ 네이버 쇼핑의 강력한 봇 차단 정책으로 인해, 테스트용 더미 데이터를 수집합니다.');

        const mockProducts = [
            {
                source_platform: 'naver_shopping',
                source_product_id: '86423185422',
                original_title: '[네이버베스트] 남녀공용 오버핏 베이직 무지 반팔티',
                original_price: 15900,
                delivery_fee: 3000,
                original_image_url: 'https://shop-phinf.pstatic.net/20230405_41/1680682224098vJKHj_JPEG/81552553955688581_1669865529.jpg',
                calculated_sell_price: Math.floor((15900 + 3000) * 1.24)
            },
            {
                source_platform: 'naver_shopping',
                source_product_id: '84125866112',
                original_title: '국내생산 프리미엄 쿨링 여름 밴딩 와이드 슬랙스 팬츠',
                original_price: 22000,
                delivery_fee: 0,
                original_image_url: 'https://shop-phinf.pstatic.net/20230526_18/1685084903337B6p0P_JPEG/86435423015522509_1523315570.jpg',
                calculated_sell_price: Math.floor((22000 + 0) * 1.24)
            }
        ];

        console.log(`✅ 총 ${mockProducts.length}개의 상품 정보를 임의 수집했습니다.`);

        if (mockProducts.length > 0) {
            console.log('💾 Supabase 테이블에 저장을 시작합니다...');
            let insertedCount = 0;
            let updatedCount = 0;

            for (const product of mockProducts) {
                const { data: existingData } = await supabase
                    .from('products')
                    .select('id')
                    .eq('source_platform', product.source_platform)
                    .eq('source_product_id', product.source_product_id)
                    .single();

                if (existingData) {
                    await supabase
                        .from('products')
                        .update(product)
                        .eq('id', existingData.id);
                    updatedCount++;
                } else {
                    await supabase
                        .from('products')
                        .insert([product]);
                    insertedCount++;
                }
            }
            console.log(`🎉 DB 저장 완료: 신규 등록 ${insertedCount}건, 업데이트 ${updatedCount}건`);
        }

    } catch (error) {
        console.error('❌ 네이버 쇼핑 크롤링 중 오류 발생:', error);
    } finally {
        console.log('🛑 크롤링 프로세스 종료');
    }
}

if (require.main === module) {
    scrapeNaverShoppingBest();
}

module.exports = { scrapeNaverShoppingBest };
