import pandas as pd
import json
from pathlib import Path

# convert.py 파일이 위치한 폴더(goods_list) 기준 경로 설정
BASE_DIR = Path(__file__).resolve().parent

# 같은 폴더(goods_list)에 있는 엑셀 파일 찾기 (또는 파일명 직접 지정)
excel_files = list(BASE_DIR.glob("*.xlsx"))
if not excel_files:
    raise FileNotFoundError(f"{BASE_DIR} 폴더 안에 .xlsx 파일이 없습니다.")

# 특정 파일명을 고정하고 싶으면 아래 주석을 해제하고 파일명을 적어주세요.
# excel_path = BASE_DIR / "ViralC_일괄등록_배포_261026.xlsx"
excel_path = excel_files[0]
output_path = BASE_DIR / "products.json"

# 엑셀 파일 읽기 (첫 번째 시트 기준)
df = pd.read_excel(excel_path, sheet_name=0)

data = []
for index, row in df.iterrows():
    # 상품명(C열)이 비어있는 빈 행은 건너뛰기
    if pd.isna(row.iloc[2]):
        continue

    # 상품설명(F열) 가져오기 및 문자열 변환
    raw_desc = str(row.iloc[5]) if pd.notna(row.iloc[5]) else ""
    clean_desc = raw_desc.replace('\\"', '"').replace('\\\\', '\\')

    # 판매가(D열) 숫자 안전 처리 (NaN 방지)
    price = int(row.iloc[3]) if pd.notna(row.iloc[3]) else 0

    item = {
        "brand": str(row.iloc[1]).strip() if pd.notna(row.iloc[1]) else "",  # B열: 브랜드명
        "name": str(row.iloc[2]).strip(),                                    # C열: 상품명
        "price": price,                                                      # D열: 판매가
        "desc": clean_desc,                                                  # F열: 정제된 상품설명 (HTML)
        "image": str(row.iloc[6]).strip() if pd.notna(row.iloc[6]) else ""   # G열: 대표이미지 URL
    }
    data.append(item)

# 같은 폴더(goods_list/products.json)로 저장
with open(output_path, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=4)

print(f"[{excel_path.name}] -> [{output_path.name}] 총 {len(data)}개의 상품 데이터가 변환되었습니다.")