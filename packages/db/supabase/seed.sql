-- ============================================================================
-- SaparGo — All 12 Kyrgyzstan Destinations Seed Data (Sprint 2)
-- Safe to re-run (UPSERT on slug)
-- ============================================================================

INSERT INTO public.destinations (
  slug,
  name_i18n,
  summary_i18n,
  region,
  requires_border_permit,
  permit_zone_code,
  vehicle_requirement,
  road_status,
  best_months,
  latitude,
  longitude,
  offline_bundle_size_mb,
  fair_prices_json,
  cover_image_url,
  is_published
) VALUES
(
  'kel-suu',
  '{"en":"Kel-Suu Lake","ru":"Озеро Кель-Суу","tr":"Kel-Suu Gölü","ky":"Көл-Суу көлү","ar":"بحيرة كيل-سو"}'::jsonb,
  '{"en":"Dramatic turquoise canyon lake at 3,514 m near the Chinese border. 4x4 vehicle and Border Permit mandatory.","ru":"Бирюзовое озеро в скальном каньоне на высоте 3514 м у границы с Китаем. Нужны 4x4 и погранпропуск.","tr":"Çin sınırına yakın 3.514 m rakımlı turkuaz kanyon gölü. 4x4 araç ve Sınır İzni zorunludur.","ky":"Кытай чек арасына жакын 3514 м бийиктиктеги көгүлтүр көл. 4x4 унаа жана чек ара уруксаты милдеттүү.","ar":"بحيرة فيروزية ساحرة وسط وادٍ صخري على ارتفاع 3,514 م. تتطلب سيارة دفع رباعي وتصريحاً حدودياً."}'::jsonb,
  'Naryn', true, 'NARYN_KELSUU', '4x4_required', 'caution', ARRAY[6,7,8,9],
  40.6975, 76.3822, 48.0,
  '{"horse_to_lake_kgs":1500,"boat_ride_kgs":1000,"yurt_night_with_meals_kgs":3000}'::jsonb,
  '/images/destinations/kel-suu-hero.jpg', true
),
(
  'son-kul',
  '{"en":"Son-Köl Lake","ru":"Озеро Сон-Куль","tr":"Son-Köl Yaylası","ky":"Соң-Көл жайлоосу","ar":"بحيرة سون-كول"}'::jsonb,
  '{"en":"High-altitude nomadic summer pasture (3,016 m) famous for lakeside yurt camps, wild horses, and starlit skies.","ru":"Высокогорное кочевое пастбище (3016 м) с юрточными лагерями у воды, табунами и звёздным небом.","tr":"3.016 m rakımda göl kenarı yurt kampları, özgür atlar ve yıldızlı gökyüzüyle ünlü geleneksel göçebe yaylası.","ky":"3016 м бийиктиктеги боз үй лагерлери, жылкы үйүрлөрү жана жылдыздуу түнү менен белгилүү жайлоо.","ar":"مرعى جبلي مرتفع (3,016 م) يشتهر بمخيمات اليورت على ضفاف البحيرة والخيول البرية والسماء المرصعة بالنجوم."}'::jsonb,
  'Naryn', false, null, '4x4_required', 'open', ARRAY[6,7,8,9],
  41.8428, 75.1342, 42.0,
  '{"horse_day_kgs":2000,"yurt_night_with_meals_kgs":2800,"bishkek_shared_4x4_usd":45}'::jsonb,
  '/images/destinations/son-kul-hero.jpg', true
),
(
  'ala-kol',
  '{"en":"Ala-Köl Lake","ru":"Озеро Ала-Куль","tr":"Ala-Köl Gölü","ky":"Ала-Көл көлү","ar":"بحيرة ألا-كول"}'::jsonb,
  '{"en":"Iconic glacial turquoise lake at 3,532 m on the classic multi-day alpine trek from Karakol to Altyn-Arashan.","ru":"Легендарное ледниковое озеро на высоте 3532 м на горном маршруте из Каракола в Алтын-Арашан.","tr":"Karakol''dan Altyn-Arashan''a uzanan efsanevi Tanrı Dağları yürüyüş rotasında 3.532 m rakımlı buzul gölü.","ky":"Караколдон Алтын-Арашанга чейинки тоо жүрүшүндөгү 3532 м бийиктиктеги керемет мөңгү көлү.","ar":"بحيرة جليدية فيروزية ساحرة على ارتفاع 3,532 م ضمن أشهر مسار مشي جبلي من كاراكول إلى ألتين-أراشان."}'::jsonb,
  'Issyk-Kul', false, null, 'hiking_only', 'open', ARRAY[7,8,9],
  42.3231, 78.5322, 54.0,
  '{"park_entry_kgs":250,"karakol_taxi_trailhead_kgs":500,"porter_day_kgs":3000}'::jsonb,
  '/images/destinations/ala-kol-hero.jpg', true
),
(
  'altyn-arashan',
  '{"en":"Altyn-Arashan","ru":"Алтын-Арашан","tr":"Altyn-Arashan","ky":"Алтын-Арашан","ar":"ألتين-أراشان"}'::jsonb,
  '{"en":"Spruce-clad alpine valley with natural geothermal hot springs beside a glacier river, reached by UAZ 4x4 or on foot.","ru":"Хвойная долина с природными термальными ваннами у ледниковой реки — путь на УАЗ 4x4 или пешком.","tr":"Buzul nehri kenarında doğal taş kaplıca havuzları ve çam ormanları; UAZ 4x4 veya yürüyüşle ulaşılır.","ky":"Карагайлуу өрөөндөгү табигый ысык булактар — УАЗ 4x4 унаасы же жөө жетүүгө болот.","ar":"وادي صنوبر جبلي يضم ينابيع حارة طبيعية بجانب نهر جليدي، يمكن الوصول إليه بسيارات 4x4 أو سيراً على الأقدام."}'::jsonb,
  'Issyk-Kul', false, null, '4x4_required', 'caution', ARRAY[5,6,7,8,9,10],
  42.3756, 78.6119, 36.0,
  '{"uaz_roundtrip_karakol_kgs":7000,"hot_spring_entry_kgs":500,"guesthouse_night_kgs":2500}'::jsonb,
  '/images/destinations/altyn-arashan-hero.jpg', true
),
(
  'skazka',
  '{"en":"Skazka Canyon","ru":"Каньон Сказка","tr":"Skazka Kanyonu","ky":"Жомок капчыгайы","ar":"وادي سكازكا الخيالي"}'::jsonb,
  '{"en":"Surreal wind-sculpted red sandstone spires on the southern shore of Issyk-Kul, glowing fiery orange at golden hour.","ru":"Фантастические красные песчаники на южном берегу Иссык-Куля, пылающие на закате.","tr":"Issık-Göl güney kıyısında rüzgârla şekillenmiş kızıl kumtaşı kanyonu; gün batımında nefes kesici.","ky":"Ысык-Көлдүн түштүк жээгиндеги шамал оюп жасаган кызыл аскалар — күн батканда укмуш кооз.","ar":"تشكيلات صخرية حمراء مذهلة نحتتها الرياح على الشاطئ الجنوبي لبحيرة إيسيك-كول، تتوهج عند الغروب."}'::jsonb,
  'Issyk-Kul', false, null, 'sedan_ok', 'open', ARRAY[4,5,6,7,8,9,10],
  42.1449, 77.3522, 28.0,
  '{"canyon_entry_kgs":50,"bokonbayevo_taxi_kgs":800}'::jsonb,
  '/images/destinations/skazka-hero.jpg', true
),
(
  'tash-rabat',
  '{"en":"Tash Rabat","ru":"Таш-Рабат","tr":"Taş Rabat","ky":"Таш-Рабат","ar":"تاش رباط"}'::jsonb,
  '{"en":"Best-preserved stone caravanserai on the Silk Road hidden in a serene 3,200 m mountain valley surrounded by yurt camps.","ru":"Лучше всего сохранившийся каменный караван-сарай Великого Шёлкового пути в горной долине на высоте 3200 м.","tr":"İpek Yolu''nun en iyi korunmuş taş kervansarayı; 3.200 m rakımlı yemyeşil vadide yurt kamplarıyla çevrili.","ky":"Улуу Жибек Жолундагы эң жакшы сакталган таш кербен сарайы — 3200 м бийиктиктеги жашыл өрөөндө.","ar":"أفضل خان حجري محفوظ على طريق الحرير في وادٍ جبلي هادئ على ارتفاع 3,200 م محاط بمخيمات اليورت."}'::jsonb,
  'Naryn', false, null, 'sedan_ok', 'open', ARRAY[5,6,7,8,9,10],
  40.8244, 75.2917, 34.0,
  '{"caravanserai_entry_kgs":200,"yurt_night_with_meals_kgs":2800,"naryn_taxi_kgs":3500}'::jsonb,
  '/images/destinations/tash-rabat-hero.jpg', true
),
(
  'ala-archa',
  '{"en":"Ala-Archa National Park","ru":"Национальный парк Ала-Арча","tr":"Ala-Arça Milli Parkı","ky":"Ала-Арча улуттук паркы","ar":"محمية ألا-أرتشا الوطنية"}'::jsonb,
  '{"en":"Year-round alpine gorge just south of Bishkek with day hikes to Ak-Sai Waterfall and Ratsek Glacier Hut.","ru":"Высокогорное ущелье рядом с Бишкеком: водопад Ак-Сай и тропа к хижине Рацека.","tr":"Bişkek''in hemen güneyinde yıl boyu açık milli park; Ak-Sai Şelalesi ve Ratsek Buzul rotaları.","ky":"Бишкекке эң жакын тоо капчыгайы: Ак-Сай шаркыратмасы жана Рацек лагери.","ar":"وادٍ جبلي مفتوح طوال العام جنوب بيشكيك مع مسارات مشي إلى شلال أك-ساي وكوخ راتسيك."}'::jsonb,
  'Chuy', false, null, 'sedan_ok', 'open', ARRAY[1,2,3,4,5,6,7,8,9,10,11,12],
  42.5648, 74.4822, 32.0,
  '{"park_car_entry_kgs":700,"bishkek_taxi_oneway_kgs":900}'::jsonb,
  '/images/destinations/ala-archa-hero.jpg', true
),
(
  'jeti-oguz',
  '{"en":"Jeti-Ögüz Canyon","ru":"Ущелье Джети-Огуз","tr":"Jeti-Ögüz Kanyonu","ky":"Жети-Өгүз капчыгайы","ar":"وادي جيتي-أوغوز"}'::jsonb,
  '{"en":"Iconic crimson sandstone cliffs rising above emerald spruce meadows and the Kok-Jaiyk yurt pasture.","ru":"Знаменитые красные скалы над хвойными лугами и летним пастбищем Кок-Жайык.","tr":"Zümrüt çam yaylalarının üzerinde yükselen meşhur kızıl kayalıklar ve Kök-Jayık yurt vadisi.","ky":"Карагайлуу жайлоонун үстүндөгү белгилүү кызыл аскалар жана Көк-Жайык өрөөнү.","ar":"منحدرات صخرية قرمزية شهيرة ترتفع فوق مروج الصنوبر ومراعي كوك-جايك الصيفية."}'::jsonb,
  'Issyk-Kul', false, null, 'sedan_ok', 'open', ARRAY[5,6,7,8,9,10],
  42.3338, 78.2345, 30.0,
  '{"karakol_taxi_kgs":800,"horse_hour_kgs":500}'::jsonb,
  '/images/destinations/jeti-oguz-hero.jpg', true
),
(
  'issyk-kul',
  '{"en":"Issyk-Kul South Shore","ru":"Южный берег Иссык-Куля","tr":"Issık-Göl Güney Kıyısı","ky":"Ысык-Көлдүн түштүк жээги","ar":"الشاطئ الجنوبي لإيسيك-كول"}'::jsonb,
  '{"en":"World''s second-largest alpine lake ringed by snow-capped peaks, eagle hunters in Bokonbayevo, and wild beaches.","ru":"Второе по величине горное озеро мира, соколиная охота в Боконбаево и дикие пляжи.","tr":"Karlı zirvelerle çevrili dünyanın en büyük ikinci dağ gölü, Bokonbayevo kartal avcıları ve sakin kıyılar.","ky":"Кардуу чокулар менен курчалган дүйнөдөгү экинчи чоң тоо көлү жана Бөкөнбаевдеги бүркүтчүлөр.","ar":"ثاني أكبر بحيرة جبلية في العالم تحيط بها القمم الثلجية وصيادو النسور في بوكونباييفو."}'::jsonb,
  'Issyk-Kul', false, null, 'sedan_ok', 'open', ARRAY[5,6,7,8,9,10],
  42.1128, 77.0021, 44.0,
  '{"eagle_show_group_kgs":4000,"yurt_beach_night_kgs":2500}'::jsonb,
  '/images/destinations/issyk-kul-hero.jpg', true
),
(
  'arslanbob',
  '{"en":"Arslanbob Walnut Forest","ru":"Ореховый лес Арсланбоб","tr":"Arslanbob Ceviz Ormanları","ky":"Арстанбап жаңгак токою","ar":"غابة جوز أرسلانبوب"}'::jsonb,
  '{"en":"Lush southern mountain village famed for ancient walnut groves, 80 m waterfalls, and warm CBT homestays.","ru":"Живописное горное село на юге с древними ореховыми рощами, 80-метровым водопадом и гостевыми домами.","tr":"Asırlık ceviz ormanları, 80 metrelik şelalesi ve misafirperver köy evleriyle güneyin yeşil hazinesi.","ky":"Байыркы жаңгак токойлору, 80 м шаркыратмасы жана меймандос айылы менен белгилүү өрөөн.","ar":"قرية جبلية خضراء تشتهر بغابات الجوز القديمة وشلال بارتفاع 80 متراً وبيوت الضيافة التقليدية."}'::jsonb,
  'Jalal-Abad', false, null, 'sedan_ok', 'open', ARRAY[4,5,6,7,8,9,10],
  41.3378, 72.9317, 38.0,
  '{"cbt_homestay_with_meals_kgs":1800,"waterfall_4x4_kgs":1500}'::jsonb,
  '/images/destinations/arslanbob-hero.jpg', true
),
(
  'chunkurchak',
  '{"en":"Chunkurchak Gorge","ru":"Ущелье Чункурчак","tr":"Çunkurçak Vadisi","ky":"Чуңкурчак жайлоосу","ar":"وادي تشونكورتشاك"}'::jsonb,
  '{"en":"Scenic high meadow 45 minutes from Bishkek with ethno-yurts, paragliding views, and winter skiing.","ru":"Живописное плато в 45 минутах от Бишкека: этно-юрты, виды на хребет и катание зимой.","tr":"Bişkek''e 45 dk mesafede etno-yurt kampları, nefes kesen dağ panoraması ve kışın kayak keyfi.","ky":"Бишкектен 45 мүнөттө жайгашкан кооз жайлоо, этно-боз үйлөр жана кышкы лыжа базасы.","ar":"مرج جبلي خلاب على بُعد 45 دقيقة من بيشكيك يضم مخيمات يورت ومناظر بانورامية وتزلجاً شتوياً."}'::jsonb,
  'Chuy', false, null, 'sedan_ok', 'open', ARRAY[1,2,3,5,6,7,8,9,10,12],
  42.6392, 74.6214, 24.0,
  '{"bishkek_taxi_kgs":1200,"ski_day_pass_kgs":1500}'::jsonb,
  '/images/destinations/chunkurchak-hero.jpg', true
),
(
  'kol-tor',
  '{"en":"Köl-Tör Lake (Kegeti)","ru":"Озеро Кёль-Тор (Кегети)","tr":"Köl-Tör Gölü (Kegeti)","ky":"Көл-Төр көлү (Кегети)","ar":"بحيرة كول-تور (كيجيتي)"}'::jsonb,
  '{"en":"Rewarding 3-hour pine forest trek in Kegeti Gorge leading to a vivid emerald glacial lake — top day trip from Bishkek.","ru":"Трёхчасовой поход через еловый лес в ущелье Кегети к ярко-бирюзовому озеру — лучший однодневный трек из Бишкека.","tr":"Kegeti Vadisi''nde çam ormanlarından 3 saatlik yürüyüşle ulaşılan zümrüt yeşili göl — Bişkek''in en iyi günübirlik rotası.","ky":"Кегети капчыгайындагы карагай токою аркылуу 3 саатта жетчү зымырыт көл.","ar":"رحلة مشي لـ 3 ساعات عبر غابة الصنوبر في وادي كيجيتي نحو بحيرة زمردية خلابة قرب بيشكيك."}'::jsonb,
  'Chuy', false, null, 'hiking_only', 'open', ARRAY[6,7,8,9,10],
  42.5091, 75.1583, 26.0,
  '{"bishkek_roundtrip_taxi_kgs":3500}'::jsonb,
  '/images/destinations/kol-tor-hero.jpg', true
)
ON CONFLICT (slug) DO UPDATE SET
  name_i18n = EXCLUDED.name_i18n,
  summary_i18n = EXCLUDED.summary_i18n,
  region = EXCLUDED.region,
  road_status = EXCLUDED.road_status,
  offline_bundle_size_mb = EXCLUDED.offline_bundle_size_mb,
  fair_prices_json = EXCLUDED.fair_prices_json,
  cover_image_url = COALESCE(EXCLUDED.cover_image_url, public.destinations.cover_image_url),
  is_published = EXCLUDED.is_published;
