/* Langues du site : français (d'origine), anglais, espagnol, italien, chinois mandarin, portugais, arabe.
   Le français reste écrit dans les pages ; ce fichier traduit chaque texte au moment où il apparaît, avant l'affichage.
   Lien direct dans une langue : ajouter ?lang=en, es, it, zh, pt ou ar à l'adresse. En français, rien n'est modifié. */
(function () {
  var L = ['fr', 'en', 'es', 'it', 'zh', 'pt', 'ar'], NOMS = ['Français', 'English', 'Español', 'Italiano', '中文', 'Português', 'العربية'], TITRES = ['Langue', 'Language', 'Idioma', 'Lingua', '语言', 'Idioma', 'اللغة'];
  var D = {
    "SKY 180 · Kinshasa · Visite privée": ["SKY 180 · Kinshasa · Private tour", "SKY 180 · Kinshasa · Visita privada", "SKY 180 · Kinshasa · Visita privata", "SKY 180 · 金沙萨 · 私享看房", "SKY 180 · Kinshasa · Visita privada", "SKY 180 · كينشاسا · زيارة خاصة"],
    "La tour SKY 180 au crépuscule": ["SKY 180 tower at dusk", "La torre SKY 180 al anochecer", "La torre SKY 180 al crepuscolo", "暮色中的SKY 180大厦", "A torre SKY 180 ao anoitecer", "برج SKY 180 عند الغروب"],
    "Étages et balcons": ["Floors and balconies", "Plantas y balcones", "Piani e balconi", "楼层与阳台", "Andares e varandas", "الطوابق والشرفات"],
    "Vue 360°, glissez pour regarder tout autour": ["360° view, drag to look around", "Vista 360°, desliza para mirar alrededor", "Vista a 360°, trascina per guardarti intorno", "360°全景，拖动即可环顾四周", "Vista 360°, arraste para olhar em volta", "عرض 360 درجة، اسحب لتنظر حولك"],
    "Entrer dans la visite de SKY 180": ["Start the SKY 180 tour", "Empezar la visita de SKY 180", "Inizia la visita di SKY 180", "开始参观SKY 180", "Entrar na visita da SKY 180", "ابدأ جولة SKY 180"],
    "Étages résidentiels": ["Residential floors", "Plantas residenciales", "Piani residenziali", "住宅楼层", "Andares residenciais", "الطوابق السكنية"],
    "Appartements par étage": ["Apartments per floor", "Apartamentos por planta", "Appartamenti per piano", "每层公寓数", "Apartamentos por andar", "الشقق في كل طابق"],
    "Chambres": ["Bedrooms", "Dormitorios", "Camere", "卧室", "Quartos", "غرف نوم"],
    "Mètres de hauteur": ["Metres high", "Metros de altura", "Metri di altezza", "米高", "Metros de altura", "الارتفاع بالأمتار"],
    "Niveaux de club-house": ["Clubhouse levels", "Niveles de club social", "Livelli di club house", "会所楼层数", "Pisos do clube", "طوابق النادي"],
    "Découvrez votre appartement": ["Find your apartment", "Descubre tu apartamento", "Scopri il tuo appartamento", "寻找您的公寓", "Descubra o seu apartamento", "اكتشف شقتك"],
    "Cliquez sur la tour pour choisir votre étage": ["Click the tower to choose your floor", "Haz clic en la torre para elegir tu planta", "Clicca sulla torre per scegliere il piano", "点击大厦，选择楼层", "Clique na torre para escolher o andar", "انقر على البرج لاختيار الطابق"],
    "Touchez la tour pour choisir votre étage": ["Tap the tower to choose your floor", "Toca la torre para elegir tu planta", "Tocca la torre per scegliere il piano", "轻触大厦，选择楼层", "Toque na torre para escolher o andar", "المس البرج لاختيار الطابق"],
    "Visite virtuelle ·": ["Virtual tour ·", "Visita virtual ·", "Visita virtuale ·", "虚拟看房 ·", "Visita virtual ·", "جولة افتراضية ·"],
    "SKY 180, accueil": ["SKY 180, home", "SKY 180, inicio", "SKY 180, pagina iniziale", "SKY 180 首页", "SKY 180, início", "SKY 180، الصفحة الرئيسية"],
    "Le luxe au-delà de l'horizon": ["Luxury beyond the horizon", "El lujo más allá del horizonte", "Il lusso oltre l’orizzonte", "奢华，超越天际", "O luxo para além do horizonte", "فخامة تتجاوز الأفق"],
    "Menu": ["Menu", "Menú", "Menu", "菜单", "Menu", "القائمة"],
    "Résidences": ["Residences", "Residencias", "Residenze", "住宅", "Residências", "الشقق"],
    "Club-house": ["Clubhouse", "Club social", "Club house", "会所", "Clube", "النادي"],
    "Espaces communs": ["Shared spaces", "Zonas comunes", "Spazi comuni", "公共空间", "Áreas comuns", "المرافق المشتركة"],
    "Couper le son": ["Turn sound off", "Quitar el sonido", "Disattiva l’audio", "关闭声音", "Desligar o som", "إيقاف الصوت"],
    "Activer le son": ["Turn sound on", "Activar el sonido", "Attiva l’audio", "打开声音", "Ligar o som", "تشغيل الصوت"],
    "Visite privée": ["Private visit", "Visita privada", "Visita privata", "预约看房", "Visita privada", "زيارة خاصة"],
    "Liste des étages": ["List of floors", "Lista de plantas", "Elenco dei piani", "楼层列表", "Lista de andares", "قائمة الطوابق"],
    "Étage": ["Floor", "Planta", "Piano", "楼层", "Andar", "الطابق"],
    "Surface": ["Area", "Superficie", "Superficie", "面积", "Área", "المساحة"],
    "1 à 3 chambres · 89 à 194 m²": ["1 to 3 bedrooms · 89 to 194 m²", "De 1 a 3 dormitorios · de 89 a 194 m²", "Da 1 a 3 camere · da 89 a 194 m²", "1至3间卧室 · 89至194 m²", "1 a 3 quartos · 89 a 194 m²", "من 1 إلى 3 غرف نوم · من 89 إلى 194 م²"],
    "Prix sur demande": ["Price on request", "Precio a consultar", "Prezzo su richiesta", "价格面议", "Preço sob consulta", "السعر عند الطلب"],
    "Sur demande": ["On request", "A consultar", "Su richiesta", "面议", "Sob consulta", "عند الطلب"],
    "Entrer à l'étage": ["Go to this floor", "Ir a la planta", "Vai al piano", "进入该楼层", "Entrar no andar", "ادخل إلى الطابق"],
    "Survolez un étage ou un balcon": ["Hover over a floor or a balcony", "Pasa el cursor por una planta o un balcón", "Passa il mouse su un piano o un balcone", "将鼠标移到楼层或阳台上", "Passe o cursor por um andar ou uma varanda", "مرّر المؤشر فوق طابق أو شرفة"],
    "Touchez un étage ou un balcon": ["Tap a floor or a balcony", "Toca una planta o un balcón", "Tocca un piano o un balcone", "轻触楼层或阳台", "Toque num andar ou numa varanda", "المس طابقًا أو شرفة"],
    "Allumer seulement les appartements disponibles de ce type": ["Light up only the available apartments of this type", "Iluminar solo los apartamentos disponibles de este tipo", "Illumina solo gli appartamenti disponibili di questo tipo", "仅点亮该户型的可售公寓", "Acender só os apartamentos disponíveis deste tipo", "إضاءة الشقق المتاحة من هذا النوع فقط"],
    "Tous": ["All", "Todos", "Tutti", "全部", "Todos", "الكل"],
    "Lumière allumée": ["Light on", "Luz encendida", "Luce accesa", "亮灯", "Luz acesa", "ضوء مضاء"],
    "Lumière éteinte": ["Light off", "Luz apagada", "Luce spenta", "熄灯", "Luz apagada", "ضوء مطفأ"],
    "Libre": ["Available", "Libre", "Libero", "可售", "Livre", "متاحة"],
    "Occupé": ["Taken", "Ocupado", "Occupato", "已预订", "Ocupado", "محجوزة"],
    "Prix": ["Price", "Precio", "Prezzo", "价格", "Preço", "السعر"],
    "Partager ce lien": ["Share this link", "Compartir este enlace", "Condividi questo link", "分享此链接", "Partilhar este link", "شارك هذا الرابط"],
    "Retour": ["Back", "Volver", "Indietro", "返回", "Voltar", "رجوع"],
    "Glissez pour regarder tout autour · le plan vous mène aux autres pièces": ["Drag to look around · use the plan to reach other rooms", "Desliza para mirar alrededor · el plano te lleva a las demás estancias", "Trascina per guardarti intorno · la piantina ti porta nelle altre stanze", "拖动环顾四周 · 通过平面图前往其他房间", "Arraste para olhar em volta · a planta leva-o às outras divisões", "اسحب لتنظر حولك · استخدم المخطط للانتقال إلى الغرف الأخرى"],
    "Touchez le sol pour avancer · glissez pour regarder autour": ["Tap the floor to move · drag to look around", "Toca el suelo para avanzar · desliza para mirar alrededor", "Tocca il pavimento per avanzare · trascina per guardarti intorno", "轻触地面前进 · 拖动环顾四周", "Toque no chão para avançar · arraste para olhar em volta", "المس الأرضية لتتقدم · اسحب لتنظر حولك"],
    "Cliquez au sol pour avancer · glissez pour regarder autour": ["Click the floor to move · drag to look around", "Haz clic en el suelo para avanzar · arrastra para mirar alrededor", "Clicca sul pavimento per avanzare · trascina per guardarti intorno", "点击地面前进 · 拖动环顾四周", "Clique no chão para avançar · arraste para olhar em volta", "انقر على الأرضية لتتقدم · اسحب لتنظر حولك"],
    "Visite : glissez pour regarder, cliquez au sol pour avancer": ["Tour: drag to look around, click the floor to move", "Visita: arrastra para mirar, haz clic en el suelo para avanzar", "Visita: trascina per guardare, clicca sul pavimento per avanzare", "参观：拖动查看，点击地面前进", "Visita: arraste para olhar, clique no chão para avançar", "الجولة: اسحب لتنظر حولك، وانقر على الأرضية لتتقدم"],
    "Plan de l'appartement": ["Apartment floor plan", "Plano del apartamento", "Piantina dell’appartamento", "公寓平面图", "Planta do apartamento", "مخطط الشقة"],
    "Plan": ["Plan", "Plano", "Piantina", "平面图", "Planta", "المخطط"],
    "Plan 3D": ["3D plan", "Plano 3D", "Piantina 3D", "3D户型图", "Planta 3D", "مخطط ثلاثي الأبعاد"],
    "vous êtes ici": ["you are here", "estás aquí", "sei qui", "您在这里", "está aqui", "أنت هنا"],
    "Appartement": ["Apartment", "Apartamento", "Appartamento", "公寓", "Apartamento", "شقة"],
    "Appartements": ["Apartments", "Apartamentos", "Appartamenti", "公寓", "Apartamentos", "شقق"],
    "Bienvenue chez vous": ["Welcome home", "Bienvenido a casa", "Benvenuto a casa", "欢迎回家", "Bem-vindo a casa", "أهلًا بك في بيتك"],
    "Pièces": ["Rooms", "Estancias", "Stanze", "房间", "Divisões", "الغرف"],
    "Mode vidéo : la visite filmée en drone": ["Video mode: the drone tour", "Modo vídeo: la visita en dron", "Modalità video: la visita con il drone", "视频模式：无人机视角看房", "Modo vídeo: a visita filmada por drone", "وضع الفيديو: جولة مصوّرة بطائرة الدرون"],
    "Mode vidéo": ["Video mode", "Modo vídeo", "Modalità video", "视频模式", "Modo vídeo", "وضع الفيديو"],
    "vol en drone": ["drone flight", "vuelo en dron", "volo in drone", "无人机飞行", "voo de drone", "تصوير بالدرون"],
    "Ouvrir la porte": ["Open the door", "Abrir la puerta", "Apri la porta", "打开房门", "Abrir a porta", "افتح الباب"],
    "Retour à l'étage": ["Back to the floor", "Volver a la planta", "Torna al piano", "返回楼层", "Voltar ao andar", "العودة إلى الطابق"],
    "Retour à la tour": ["Back to the tower", "Volver a la torre", "Torna alla torre", "返回大厦", "Voltar à torre", "العودة إلى البرج"],
    "Retour à la maquette": ["Back to the 3D plan", "Volver a la maqueta", "Torna al modello 3D", "返回3D模型", "Voltar à maquete", "العودة إلى المجسّم"],
    "Photo de la ville : MONUSCO/Myriam Asmani,": ["City photo: MONUSCO/Myriam Asmani,", "Foto de la ciudad: MONUSCO/Myriam Asmani,", "Foto della città: MONUSCO/Myriam Asmani,", "城市照片：MONUSCO/Myriam Asmani，", "Foto da cidade: MONUSCO/Myriam Asmani,", "صورة المدينة: MONUSCO/Myriam Asmani،"],
    ", recadrée et colorée": [", cropped and colour-graded", ", recortada y coloreada", ", ritagliata e colorata", "，经裁剪和调色", ", recortada e com cor ajustada", "، بعد قصّها وتعديل ألوانها"],
    "Son activé": ["Sound on", "Sonido activado", "Audio attivo", "声音已开", "Som ligado", "الصوت مفعّل"],
    "Son coupé": ["Sound off", "Sonido desactivado", "Audio disattivato", "声音已关", "Som desligado", "الصوت متوقف"],
    "Passer": ["Skip", "Saltar", "Salta", "跳过", "Saltar", "تخطي"],
    "Musique : « Dreamer », Kevin MacLeod (": ["Music: “Dreamer”, Kevin MacLeod (", "Música: «Dreamer», Kevin MacLeod (", "Musica: «Dreamer», Kevin MacLeod (", "音乐：“Dreamer”，Kevin MacLeod（", "Música: “Dreamer”, Kevin MacLeod (", "الموسيقى: “Dreamer”، Kevin MacLeod ("],
    "Plein écran · casque VR": ["Full screen · VR headset", "Pantalla completa · gafas VR", "Schermo intero · visore VR", "全屏 · VR头显", "Ecrã inteiro · óculos VR", "ملء الشاشة · نظارة الواقع الافتراضي"],
    "Fermer": ["Close", "Cerrar", "Chiudi", "关闭", "Fechar", "إغلاق"],
    "Chargement du film…": ["Loading the film…", "Cargando el vídeo…", "Caricamento del video…", "视频加载中…", "A carregar o filme…", "جارٍ تحميل الفيلم…"],
    "Démonstration. Rendus 3D du promoteur ; maquettes et porte recréées en 3D d'après la brochure ; vues 360° simulées à partir de photos classiques ; seconde façade simulée ; disponibilités fictives. Prix et disponibilité à confirmer auprès de Modern Construction.": ["Demonstration. 3D renderings by the developer; models and door recreated in 3D from the brochure; 360° views simulated from standard photos; second façade simulated; availability shown is fictitious. Prices and availability to be confirmed with Modern Construction.", "Demostración. Imágenes 3D del promotor; maquetas y puerta recreadas en 3D a partir del folleto; vistas 360° simuladas a partir de fotos normales; segunda fachada simulada; disponibilidad ficticia. Precios y disponibilidad por confirmar con Modern Construction.", "Dimostrazione. Rendering 3D del costruttore; modelli e porta ricreati in 3D dalla brochure; viste a 360° simulate da foto normali; seconda facciata simulata; disponibilità fittizie. Prezzi e disponibilità da confermare con Modern Construction.", "演示版本。3D效果图由开发商提供；模型和房门根据宣传册以3D重建；360°视图由普通照片模拟生成；第二立面为模拟效果；房源状态为虚构。价格与房源请向Modern Construction确认。", "Demonstração. Imagens 3D do promotor; maquetes e porta recriadas em 3D a partir da brochura; vistas 360° simuladas a partir de fotografias normais; segunda fachada simulada; disponibilidades fictícias. Preços e disponibilidade a confirmar junto da Modern Construction.", "نسخة تجريبية. الصور ثلاثية الأبعاد مقدَّمة من المطوّر؛ أُعيد تصميم المجسّمات والباب بتقنية ثلاثية الأبعاد استنادًا إلى الكتيّب؛ مشاهد 360 درجة محاكاة انطلاقًا من صور عادية؛ الواجهة الثانية محاكاة؛ بيانات التوفر افتراضية. يُرجى تأكيد الأسعار والتوفر لدى Modern Construction."],
    "Votre navigateur est trop ancien pour afficher la visite SKY 180.": ["Your browser is too old to show the SKY 180 tour.", "Tu navegador es demasiado antiguo para mostrar la visita de SKY 180.", "Il tuo browser è troppo vecchio per mostrare la visita di SKY 180.", "您的浏览器版本过旧，无法显示SKY 180看房页面。", "O seu navegador é demasiado antigo para mostrar a visita da SKY 180.", "متصفحك قديم ولا يمكنه عرض جولة SKY 180."],
    "Mettez à jour Chrome ou Safari, puis rouvrez le lien.": ["Update Chrome or Safari, then open the link again.", "Actualiza Chrome o Safari y vuelve a abrir el enlace.", "Aggiorna Chrome o Safari, poi riapri il link.", "请更新Chrome或Safari，然后重新打开链接。", "Atualize o Chrome ou o Safari e volte a abrir o link.", "حدّث Chrome أو Safari ثم افتح الرابط من جديد."],
    "Façade principale": ["Main façade", "Fachada principal", "Facciata principale", "主立面", "Fachada principal", "الواجهة الرئيسية"],
    "Façade opposée": ["Opposite façade", "Fachada opuesta", "Facciata opposta", "背立面", "Fachada oposta", "الواجهة المقابلة"],
    "1 chambre": ["1 bedroom", "1 dormitorio", "1 camera", "1间卧室", "1 quarto", "غرفة نوم واحدة"],
    "Penthouse duplex": ["Duplex penthouse", "Ático dúplex", "Attico duplex", "复式顶层公寓", "Penthouse duplex", "بنتهاوس دوبلكس"],
    "Penthouse": ["Penthouse", "Ático", "Attico", "顶层公寓", "Penthouse", "بنتهاوس"],
    "Le dernier étage en duplex : séjour en double hauteur baigné de lumière, escalier sculptural en bois, mezzanine qui domine le salon, suite parentale, chambre à l'étage et salle de bain en pierre.": ["A duplex on the top floor: a double-height living room full of light, a sculptural wooden staircase, a mezzanine overlooking the living room, a main suite, an upstairs bedroom and a stone bathroom.", "La última planta en dúplex: salón de doble altura lleno de luz, escalera escultural de madera, altillo con vistas al salón, suite principal, dormitorio en la planta superior y baño de piedra.", "L’ultimo piano in duplex: soggiorno a doppia altezza pieno di luce, scala scultorea in legno, soppalco affacciato sul soggiorno, suite padronale, camera al piano superiore e bagno in pietra.", "顶层复式：采光充足的挑高客厅、雕塑感木质楼梯、俯瞰客厅的夹层、主卧套房、楼上卧室和石材浴室。", "O último andar em duplex: sala com pé-direito duplo cheia de luz, escada escultural em madeira, mezanino com vista para a sala, suíte principal, quarto no piso de cima e casa de banho em pedra.", "دوبلكس في الطابق الأخير: صالة بارتفاع مزدوج يغمرها الضوء، ودرج خشبي بتصميم نحتي، وميزانين يطل على الصالة، وجناح رئيسي، وغرفة نوم في الأعلى، وحمّام من الحجر."],
    "Un séjour de 8,63 m ouvert sur un balcon de plus de 10 m, une cuisine fermée avec buanderie, une chambre principale avec dressing et salle de bain, une seconde chambre avec sa salle d'eau.": ["An 8.63 m living room opening onto a balcony more than 10 m long, a separate kitchen with a laundry room, a main bedroom with a walk-in wardrobe and bathroom, and a second bedroom with its own shower room.", "Un salón de 8,63 m abierto a un balcón de más de 10 m, una cocina independiente con lavadero, un dormitorio principal con vestidor y baño, y un segundo dormitorio con su propio baño.", "Un soggiorno di 8,63 m aperto su un balcone di oltre 10 m, una cucina separata con lavanderia, una camera principale con cabina armadio e bagno, una seconda camera con bagno privato.", "8.63米长的客厅连接10米多长的阳台，独立厨房配洗衣房，主卧带衣帽间和浴室，次卧带独立卫浴。", "Uma sala de 8,63 m aberta para uma varanda com mais de 10 m, uma cozinha fechada com lavandaria, um quarto principal com closet e casa de banho, e um segundo quarto com a sua própria casa de banho.", "صالة بطول 8.63 م تنفتح على شرفة يزيد طولها على 10 م، ومطبخ مغلق مع غرفة غسيل، وغرفة نوم رئيسية مع غرفة ملابس وحمّام، وغرفة نوم ثانية بحمّامها الخاص."],
    "Salon": ["Living room", "Salón", "Soggiorno", "客厅", "Sala de estar", "الصالة"],
    "Séjour": ["Living area", "Sala de estar", "Zona giorno", "起居室", "Sala", "غرفة المعيشة"],
    "Salle à manger": ["Dining room", "Comedor", "Sala da pranzo", "餐厅", "Sala de jantar", "غرفة الطعام"],
    "Ouverte sur le séjour": ["Open to the living room", "Abierto al salón", "Aperta sul soggiorno", "与客厅相通", "Aberta para a sala", "مفتوحة على الصالة"],
    "Cuisine": ["Kitchen", "Cocina", "Cucina", "厨房", "Cozinha", "المطبخ"],
    "Entrée": ["Entrance", "Entrada", "Ingresso", "玄关", "Entrada", "المدخل"],
    "Hall de l'appartement": ["Apartment hall", "Recibidor del apartamento", "Atrio dell’appartamento", "公寓门厅", "Hall do apartamento", "ردهة الشقة"],
    "Chambre principale": ["Main bedroom", "Dormitorio principal", "Camera principale", "主卧", "Quarto principal", "غرفة النوم الرئيسية"],
    "Chambre 2": ["Bedroom 2", "Dormitorio 2", "Camera 2", "卧室2", "Quarto 2", "غرفة النوم 2"],
    "Chambre 3": ["Bedroom 3", "Dormitorio 3", "Camera 3", "卧室3", "Quarto 3", "غرفة النوم 3"],
    "À l'étage": ["Upstairs", "Planta superior", "Al piano superiore", "楼上", "No piso de cima", "في الطابق العلوي"],
    "Mezzanine": ["Mezzanine", "Altillo", "Soppalco", "夹层", "Mezanino", "الميزانين"],
    "Vue sur le double volume": ["Overlooking the double-height space", "Vistas a la doble altura", "Affaccio sulla doppia altezza", "俯瞰挑高空间", "Vista sobre o pé-direito duplo", "إطلالة على الارتفاع المزدوج"],
    "Salle de bain": ["Bathroom", "Baño", "Bagno", "浴室", "Casa de banho", "الحمّام"],
    "Buanderie": ["Laundry room", "Lavadero", "Lavanderia", "洗衣房", "Lavandaria", "غرفة الغسيل"],
    "Couloir": ["Hallway", "Pasillo", "Corridoio", "走廊", "Corredor", "الممر"],
    "Distribution des chambres": ["Leads to the bedrooms", "Acceso a los dormitorios", "Accesso alle camere", "通往各卧室", "Acesso aos quartos", "يؤدي إلى غرف النوم"],
    "Toilettes invités": ["Guest toilet", "Aseo de invitados", "Bagno di servizio", "客用卫生间", "WC social", "حمّام الضيوف"],
    "Rangement": ["Storage", "Trastero", "Ripostiglio", "储物间", "Arrumos", "المخزن"],
    "Salle d'eau": ["Shower room", "Baño con ducha", "Bagno con doccia", "淋浴间", "Casa de banho com duche", "حمّام مع دُش"],
    "Salles d'eau": ["Bathrooms", "Baños", "Bagni", "卫浴", "Casas de banho", "حمّامات"],
    "Attenante à la chambre 2": ["Next to bedroom 2", "Junto al dormitorio 2", "Accanto alla camera 2", "紧邻卧室2", "Junto ao quarto 2", "بجوار غرفة النوم 2"],
    "Dressing": ["Walk-in wardrobe", "Vestidor", "Cabina armadio", "衣帽间", "Closet", "غرفة الملابس"],
    "dressing": ["walk-in wardrobe", "vestidor", "cabina armadio", "衣帽间", "closet", "غرفة ملابس"],
    "Salle de bain parents": ["Main bathroom", "Baño principal", "Bagno padronale", "主卫", "Casa de banho principal", "الحمّام الرئيسي"],
    "Balcon": ["Balcony", "Balcón", "Balcone", "阳台", "Varanda", "الشرفة"],
    "Hall d'entrée": ["Entrance hall", "Vestíbulo", "Atrio d’ingresso", "入口大堂", "Hall de entrada", "بهو المدخل"],
    "Rez-de-chaussée": ["Ground floor", "Planta baja", "Piano terra", "首层", "Rés do chão", "الطابق الأرضي"],
    "Salon d'accueil": ["Reception lounge", "Sala de recepción", "Sala di accoglienza", "接待厅", "Sala de receção", "صالة الاستقبال"],
    "Ascenseurs": ["Lifts", "Ascensores", "Ascensori", "电梯", "Elevadores", "المصاعد"],
    "Paliers": ["Landings", "Rellanos", "Pianerottoli", "电梯厅", "Patamares", "ردهات الطوابق"],
    "Salle de sport": ["Gym", "Gimnasio", "Palestra", "健身房", "Ginásio", "صالة الرياضة"],
    "Sauna et vestiaires": ["Sauna and changing rooms", "Sauna y vestuarios", "Sauna e spogliatoi", "桑拿与更衣室", "Sauna e vestiários", "الساونا وغرف تبديل الملابس"],
    "Dernier étage": ["Top floor", "Última planta", "Ultimo piano", "顶层", "Último andar", "الطابق الأخير"],
    "double hauteur": ["double height", "doble altura", "doppia altezza", "挑高", "pé-direito duplo", "ارتفاع مزدوج"],
    "mezzanine": ["mezzanine", "altillo", "soppalco", "夹层", "mezanino", "ميزانين"],
    "Visite exclusive": ["Exclusive tour", "Visita exclusiva", "Visita esclusiva", "专属看房", "Visita exclusiva", "جولة حصرية"],
    "Découvrir le penthouse": ["See the penthouse", "Descubrir el ático", "Scopri l’attico", "参观顶层公寓", "Descobrir a penthouse", "اكتشف البنتهاوس"],
    "depuis le balcon": ["from the balcony", "desde el balcón", "dal balcone", "从阳台进入", "a partir da varanda", "من الشرفة"],
    "Disponible": ["Available", "Disponible", "Disponibile", "可售", "Disponível", "متاحة"],
    "disponible": ["available", "disponible", "disponibile", "可售", "disponível", "متاحة"],
    "réservé": ["reserved", "reservado", "prenotato", "已预订", "reservado", "محجوزة"],
    "Déjà réservé": ["Reserved", "Ya reservado", "Già prenotato", "已预订", "Já reservado", "محجوزة"],
    "visite du modèle": ["show apartment", "visita del piso piloto", "visita dell’appartamento tipo", "参观样板间", "visita ao apartamento-modelo", "زيارة الشقة النموذجية"],
    "Visiter cet appartement": ["Visit this apartment", "Visitar este apartamento", "Visita questo appartamento", "参观这套公寓", "Visitar este apartamento", "زُر هذه الشقة"],
    "Complet": ["Fully booked", "Completo", "Al completo", "已满", "Esgotado", "محجوز بالكامل"],
    "Étage complet": ["Floor fully booked", "Planta completa", "Piano al completo", "本层已满", "Andar esgotado", "الطابق محجوز بالكامل"],
    "Huit appartements autour d'un hall central desservi par quatre ascenseurs. Choisissez un appartement pour l'ouvrir.": ["Eight apartments around a central hall served by four lifts. Choose an apartment to open it.", "Ocho apartamentos alrededor de un vestíbulo central con cuatro ascensores. Elige un apartamento para abrirlo.", "Otto appartamenti intorno a un atrio centrale servito da quattro ascensori. Scegli un appartamento per aprirlo.", "八套公寓环绕中央大厅，配有四部电梯。选择一套公寓即可进入。", "Oito apartamentos à volta de um hall central servido por quatro elevadores. Escolha um apartamento para o abrir.", "ثماني شقق حول بهو مركزي تخدمه أربعة مصاعد. اختر شقة لفتحها."],
    "Lien copié : collez-le dans WhatsApp ou un e-mail.": ["Link copied. Paste it into WhatsApp or an email.", "Enlace copiado: pégalo en WhatsApp o en un correo.", "Link copiato: incollalo su WhatsApp o in un’e-mail.", "链接已复制，可粘贴到WhatsApp或邮件中。", "Link copiado. Cole-o no WhatsApp ou num e-mail.", "تم نسخ الرابط. الصقه في واتساب أو في رسالة بريد إلكتروني."],
    "Bonjour, je souhaite une visite privée de SKY 180.": ["Hello, I would like a private visit of SKY 180.", "Hola, me gustaría hacer una visita privada a SKY 180.", "Buongiorno, vorrei una visita privata di SKY 180.", "您好，我想预约参观SKY 180。", "Olá, gostaria de fazer uma visita privada à SKY 180.", "مرحبًا، أودّ حجز زيارة خاصة لبرج SKY 180."],
    "Photos du promoteur": ["Developer’s images", "Imágenes del promotor", "Immagini del costruttore", "开发商图片", "Imagens do promotor", "صور المطوّر"],
    "Fermer la galerie": ["Close the gallery", "Cerrar la galería", "Chiudi la galleria", "关闭图库", "Fechar a galeria", "إغلاق المعرض"],
    "Télécharger la brochure": ["Download the brochure", "Descargar el folleto", "Scarica la brochure", "下载宣传册", "Descarregar a brochura", "تنزيل الكتيّب"],
    "PDF · 9 Mo": ["PDF · 9 MB", "PDF · 9 MB", "PDF · 9 MB", "PDF · 9 MB", "PDF · 9 MB", "PDF · 9 ميغابايت"],
    "Image non chargée": ["Image didn’t load", "La imagen no se ha cargado", "Immagine non caricata", "图片加载失败", "Imagem não carregada", "لم يتم تحميل الصورة"],
    "Image non chargée ·": ["Image didn’t load ·", "La imagen no se ha cargado ·", "Immagine non caricata ·", "图片加载失败 ·", "Imagem não carregada ·", "لم يتم تحميل الصورة ·"],
    "Réessayer": ["Try again", "Reintentar", "Riprova", "重试", "Tentar de novo", "أعد المحاولة"],
    "Image précédente": ["Previous image", "Imagen anterior", "Immagine precedente", "上一张", "Imagem anterior", "الصورة السابقة"],
    "Image suivante": ["Next image", "Imagen siguiente", "Immagine successiva", "下一张", "Imagem seguinte", "الصورة التالية"],
    "Revenir aux vignettes": ["Back to thumbnails", "Volver a las miniaturas", "Torna alle miniature", "返回缩略图", "Voltar às miniaturas", "العودة إلى الصور المصغّرة"],
    "Glissez l'image (depuis le milieu) pour changer · touchez deux fois ou pincez pour zoomer": ["Swipe from the middle to change image · double-tap or pinch to zoom", "Desliza la imagen (desde el centro) para cambiar · toca dos veces o pellizca para ampliar", "Scorri l’immagine (dal centro) per cambiare · tocca due volte o pizzica per ingrandire", "从中间滑动切换图片 · 双击或双指缩放", "Deslize a partir do meio para mudar de imagem · toque duas vezes ou afaste os dedos para ampliar", "اسحب من وسط الصورة للانتقال إلى أخرى · المس مرتين أو باعد إصبعيك للتكبير"],
    "Flèches pour changer d'image · double-clic pour zoomer": ["Arrow keys to change image · double-click to zoom", "Flechas para cambiar de imagen · doble clic para ampliar", "Frecce per cambiare immagine · doppio clic per ingrandire", "方向键切换图片 · 双击放大", "Setas para mudar de imagem · duplo clique para ampliar", "استخدم الأسهم لتغيير الصورة · انقر مرتين للتكبير"],
    "Salles de bain et spa": ["Bathrooms and spa", "Baños y spa", "Bagni e spa", "浴室与水疗", "Casas de banho e spa", "الحمّامات والسبا"],
    "Parties communes": ["Shared areas", "Zonas comunes", "Parti comuni", "公共区域", "Áreas partilhadas", "المساحات المشتركة"],
    "La tour": ["The tower", "La torre", "La torre", "大厦", "A torre", "البرج"],
    "Brochure": ["Brochure", "Folleto", "Brochure", "宣传册", "Brochura", "الكتيّب"],
    "Okavi 360 · Visites virtuelles immobilières": ["Okavi 360 · Virtual property tours", "Okavi 360 · Visitas virtuales inmobiliarias", "Okavi 360 · Visite virtuali immobiliari", "Okavi 360 · 房地产虚拟看房", "Okavi 360 · Visitas virtuais imobiliárias", "Okavi 360 · جولات عقارية افتراضية"],
    "Visites virtuelles immobilières": ["Virtual property tours", "Visitas virtuales inmobiliarias", "Visite virtuali immobiliari", "房地产虚拟看房", "Visitas virtuais imobiliárias", "جولات عقارية افتراضية"],
    "Faites visiter vos appartements avant même qu'ils existent.": ["Show your apartments before they even exist.", "Enseña tus apartamentos antes de que existan.", "Fai visitare i tuoi appartamenti prima ancora che esistano.", "公寓未建，先看房。", "Mostre os seus apartamentos antes mesmo de existirem.", "دع عملاءك يزورون الشقق قبل أن تُبنى."],
    "Vos acheteurs survolent l'immeuble, choisissent leur étage, tournent la maquette et entrent dans l'appartement comme s'ils y étaient. Sur téléphone, tablette ou ordinateur, depuis un simple lien.": ["Your buyers fly over the building, choose a floor, turn the 3D model and walk into the apartment as if they were there. On a phone, tablet or computer, from a single link.", "Tus compradores sobrevuelan el edificio, eligen planta, giran la maqueta y entran en el apartamento como si estuvieran allí. En el móvil, la tableta o el ordenador, con un simple enlace.", "I tuoi acquirenti sorvolano l’edificio, scelgono il piano, ruotano il modello ed entrano nell’appartamento come se fossero lì. Da telefono, tablet o computer, con un semplice link.", "买家可以俯瞰大楼、选择楼层、旋转模型，并像身临其境一样走进公寓。手机、平板或电脑，一个链接即可打开。", "Os seus compradores sobrevoam o edifício, escolhem o andar, rodam a maquete e entram no apartamento como se lá estivessem. No telemóvel, tablet ou computador, a partir de um simples link.", "يحلّق المشترون فوق المبنى، ويختارون الطابق، ويديرون المجسّم، ويدخلون الشقة كأنهم فيها. على الهاتف أو الجهاز اللوحي أو الحاسوب، من رابط واحد."],
    "Voir la démo · SKY 180": ["See the demo · SKY 180", "Ver la demo · SKY 180", "Guarda la demo · SKY 180", "观看演示 · SKY 180", "Ver a demo · SKY 180", "شاهد النموذج · SKY 180"],
    "Ce que vivent vos clients": ["What your clients experience", "Lo que viven tus clientes", "Cosa vivono i tuoi clienti", "客户的看房体验", "O que os seus clientes vivem", "تجربة عملائك"],
    "Une vraie visite, pas un simple album photo.": ["A real visit, not just a photo album.", "Una visita de verdad, no un simple álbum de fotos.", "Una vera visita, non un semplice album di foto.", "真正的看房，而不只是相册。", "Uma visita a sério, não apenas um álbum de fotografias.", "زيارة حقيقية، وليست مجرد ألبوم صور."],
    "Maquette 3D d'un étage": ["3D model of a floor", "Maqueta 3D de una planta", "Modello 3D di un piano", "楼层3D模型", "Maquete 3D de um andar", "مجسّم ثلاثي الأبعاد لطابق"],
    "La maquette de l'étage": ["The 3D floor model", "La maqueta de la planta", "Il modello del piano", "楼层模型", "A maquete do andar", "مجسّم الطابق"],
    "L'étage en 3D, qu'on fait tourner du doigt pour choisir son appartement, avec les appartements libres et réservés.": ["The floor in 3D. Turn it with a finger and choose an apartment, with available and reserved ones clearly shown.", "La planta en 3D: se gira con el dedo para elegir apartamento y se ven los libres y los reservados.", "Il piano in 3D, da ruotare con un dito per scegliere l’appartamento, con quelli liberi e quelli prenotati.", "3D楼层，用手指旋转即可挑选公寓，可售与已预订一目了然。", "O andar em 3D, que se roda com o dedo para escolher o apartamento, com os livres e os reservados.", "الطابق بشكل ثلاثي الأبعاد، تديره بإصبعك لتختار شقتك، مع بيان الشقق المتاحة والمحجوزة."],
    "Chambre en visite 360°": ["Bedroom in the 360° tour", "Dormitorio en visita 360°", "Camera nella visita a 360°", "360°看房中的卧室", "Quarto na visita 360°", "غرفة نوم في جولة 360 درجة"],
    "La visite à 360°": ["The 360° tour", "La visita a 360°", "La visita a 360°", "360°看房", "A visita a 360°", "جولة 360 درجة"],
    "On passe la porte et on se promène de pièce en pièce, en haute définition, en regardant tout autour de soi.": ["Go through the door and walk from room to room in high definition, looking all around you.", "Cruzas la puerta y paseas de una estancia a otra, en alta definición, mirando a tu alrededor.", "Varchi la porta e passeggi di stanza in stanza, in alta definizione, guardandoti intorno.", "走进房门，在高清画面中逐间漫步，环顾四周。", "Passa-se a porta e passeia-se de divisão em divisão, em alta definição, a olhar em volta.", "تعبر الباب وتتجول من غرفة إلى أخرى بدقة عالية، وتنظر في كل اتجاه."],
    "Salle de bain filmée en drone": ["Bathroom filmed by drone", "Baño filmado con dron", "Bagno ripreso con il drone", "无人机视角的浴室", "Casa de banho filmada por drone", "حمّام مصوّر بالدرون"],
    "Le film en drone": ["The drone film", "El vídeo en dron", "Il video con il drone", "无人机影片", "O filme em drone", "فيلم الدرون"],
    "Un vol fluide à travers tout l'appartement, à partager sur WhatsApp et les réseaux.": ["A smooth flight through the whole apartment, ready to share on WhatsApp and social media.", "Un vuelo fluido por todo el apartamento, para compartir en WhatsApp y en redes.", "Un volo fluido in tutto l’appartamento, da condividere su WhatsApp e sui social.", "流畅飞越整套公寓，可分享到WhatsApp和社交媒体。", "Um voo fluido por todo o apartamento, para partilhar no WhatsApp e nas redes sociais.", "تحليق سلس عبر الشقة كلها، جاهز للمشاركة على واتساب ومواقع التواصل."],
    "Pour les promoteurs et les agences": ["For developers and agencies", "Para promotores y agencias", "Per costruttori e agenzie", "面向开发商和中介", "Para promotores e agências", "للمطوّرين والوكالات العقارية"],
    "Vendez sur plan, plus vite.": ["Sell off-plan, faster.", "Vende sobre plano, más rápido.", "Vendi su carta, più in fretta.", "期房销售，更快成交。", "Venda em planta, mais depressa.", "بِع على الخارطة، وبسرعة أكبر."],
    "Avant la fin des travaux": ["Before construction ends", "Antes de terminar la obra", "Prima della fine dei lavori", "完工之前", "Antes do fim da obra", "قبل انتهاء البناء"],
    "Le client voit son futur appartement meublé alors que l'immeuble est encore en chantier.": ["Clients see their future apartment furnished while the building is still under construction.", "El cliente ve su futuro apartamento amueblado mientras el edificio sigue en obras.", "Il cliente vede il suo futuro appartamento arredato mentre l’edificio è ancora in cantiere.", "楼还在施工，客户已能看到布置好的未来的家。", "O cliente vê o seu futuro apartamento mobilado enquanto o edifício ainda está em obra.", "يرى العميل شقته المستقبلية مفروشة والمبنى ما زال قيد الإنشاء."],
    "Pour la diaspora": ["For buyers abroad", "Para quienes viven lejos", "Per chi vive all’estero", "面向海外买家", "Para quem vive no estrangeiro", "للمقيمين في الخارج"],
    "Un acheteur à Paris, Bruxelles ou Montréal visite comme s'il était sur place, sans voyager.": ["A buyer in Paris, Brussels or Montreal can visit as if they were there, without travelling.", "Un comprador en París, Bruselas o Montreal visita como si estuviera allí, sin viajar.", "Un acquirente a Parigi, Bruxelles o Montréal visita come se fosse sul posto, senza viaggiare.", "身在巴黎、布鲁塞尔或蒙特利尔的买家，无需出行即可如临现场。", "Um comprador em Paris, Bruxelas ou Montreal visita como se lá estivesse, sem viajar.", "المشتري في باريس أو بروكسل أو مونتريال يزور الشقة كأنه في المكان، دون سفر."],
    "Sans application": ["No app needed", "Sin aplicación", "Senza app", "无需安装应用", "Sem aplicação", "بلا تطبيق"],
    "Un lien suffit. Rien à installer, ça marche sur tous les téléphones.": ["One link is all it takes. Nothing to install, and it works on any phone.", "Basta un enlace. No hay nada que instalar y funciona en todos los móviles.", "Basta un link. Niente da installare, funziona su tutti i telefoni.", "一个链接就够了。无需安装，任何手机都能打开。", "Basta um link. Nada para instalar, funciona em todos os telemóveis.", "رابط واحد يكفي. لا حاجة إلى تثبيت أي شيء، ويعمل على كل الهواتف."],
    "Kinshasa": ["Kinshasa", "Kinshasa", "Kinshasa", "金沙萨", "Kinshasa", "كينشاسا"],
    "2 chambres": ["2 bedrooms", "2 dormitorios", "2 camere", "2间卧室", "2 quartos", "غرفتا نوم"],
    "2 appartements disponibles": ["2 apartments available", "2 apartamentos disponibles", "2 appartamenti disponibili", "2套可售", "2 apartamentos disponíveis", "شقتان متاحتان"],
    "m²": ["m²", "m²", "m²", "m²", "m²", "م²"]
  }, M = [[/^1 image$/, ["1 image", "1 imagen", "1 immagine", "1张图片", "1 imagem", "صورة واحدة"]],
    [/^(\d) à (\d) chambres$/, ["$1 to $2 bedrooms", "De $1 a $2 dormitorios", "Da $1 a $2 camere", "$1至$2间卧室", "De $1 a $2 quartos", "من $1 إلى $2 غرف نوم"]],
    [/^(\d+) chambres$/, ["$1 bedrooms", "$1 dormitorios", "$1 camere", "$1间卧室", "$1 quartos", "$1 غرف نوم"]],
    [/^Étage (\d+)$/, ["Floor $1", "Planta $1", "Piano $1", "$1层", "Andar $1", "الطابق $1"]],
    [/^Appartement (\d+)$/, ["Apartment $1", "Apartamento $1", "Appartamento $1", "$1号公寓", "Apartamento $1", "الشقة $1"]],
    [/^Penthouse (\d+)$/, ["Penthouse $1", "Ático $1", "Attico $1", "$1号顶层公寓", "Penthouse $1", "البنتهاوس $1"]],
    [/^(\d+) appartements$/, ["$1 apartments", "$1 apartamentos", "$1 appartamenti", "$1套公寓", "$1 apartamentos", "$1 شقق"]],
    [/^1 appartement disponible$/, ["1 apartment available", "1 apartamento disponible", "1 appartamento disponibile", "1套可售", "1 apartamento disponível", "شقة واحدة متاحة"]],
    [/^(\d+) appartements disponibles$/, ["$1 apartments available", "$1 apartamentos disponibles", "$1 appartamenti disponibili", "$1套可售", "$1 apartamentos disponíveis", "$1 شقق متاحة"]],
    [/^1 disponible$/, ["1 available", "1 disponible", "1 disponibile", "1套可售", "1 disponível", "شقة واحدة متاحة"]],
    [/^(\d+) disponibles$/, ["$1 available", "$1 disponibles", "$1 disponibili", "$1套可售", "$1 disponíveis", "المتاح: $1"]],
    [/^(\d+) disponible\(s\)$/, ["$1 available", "Disponibles: $1", "Disponibili: $1", "$1套可售", "Disponíveis: $1", "المتاح: $1"]],
    [/^Entrer à l'étage (\d+)$/, ["Go to floor $1", "Ir a la planta $1", "Vai al piano $1", "进入$1层", "Ir para o andar $1", "انتقل إلى الطابق $1"]],
    [/^Filtre : (.+?) · (.+)$/, ["Filter: $1 · $2", "Filtro: $1 · $2", "Filtro: $1 · $2", "筛选：$1 · $2", "Filtro: $1 · $2", "التصفية: $1 · $2"]],
    [/^Les appartements (.+) donnent sur l'autre façade : choisissez un étage, puis l'appartement sur le plan\.$/, ["Apartments with $1 are on the other side of the tower. Choose a floor, then pick the apartment on the plan.", "Los apartamentos de $1 dan a la otra fachada: elige una planta y luego el apartamento en el plano.", "Gli appartamenti con $1 si affacciano sull’altra facciata: scegli un piano, poi l’appartamento sulla piantina.", "$1的公寓位于大厦另一侧：请先选择楼层，再在平面图上选择公寓。", "Os apartamentos com $1 dão para a outra fachada: escolha um andar e depois o apartamento na planta.", "الشقق من هذا النوع ($1) تقع على الواجهة الأخرى: اختر طابقًا ثم اختر الشقة على المخطط."]],
    [/^Aller(?: vers)? : (.+)$/, ["Go to: $1", "Ir a: $1", "Vai a: $1", "前往：$1", "Ir para: $1", "انتقل إلى: $1"]],
    [/^(.+) \(vous êtes ici\)$/, ["$1 (you are here)", "$1 (estás aquí)", "$1 (sei qui)", "$1（您在这里）", "$1 (está aqui)", "$1 (أنت هنا)"]],
    [/^Photos du promoteur \((\d+)\)$/, ["Developer’s images ($1)", "Imágenes del promotor ($1)", "Immagini del costruttore ($1)", "开发商图片（$1）", "Imagens do promotor ($1)", "صور المطوّر ($1)"]],
    [/^Autre vue (.+)$/, ["Other view $1", "Otra vista $1", "Altra vista $1", "其他视角 $1", "Outra vista $1", "منظر آخر $1"]],
    [/^Lien à copier : (.+)$/, ["Copy this link: $1", "Enlace para copiar: $1", "Link da copiare: $1", "请复制链接：$1", "Link para copiar: $1", "انسخ هذا الرابط: $1"]],
    [/^(\d+) images$/, ["$1 images", "$1 imágenes", "$1 immagini", "$1张图片", "$1 imagens", "عدد الصور: $1"]],
    [/^Bonjour, je souhaite visiter un appartement au (\d+)e étage de SKY 180\.$/, ["Hello, I would like to visit an apartment on floor $1 of SKY 180.", "Hola, me gustaría visitar un apartamento en la planta $1 de SKY 180.", "Buongiorno, vorrei visitare un appartamento al piano $1 di SKY 180.", "您好，我想参观SKY 180 $1层的公寓。", "Olá, gostaria de visitar um apartamento no andar $1 da SKY 180.", "مرحبًا، أودّ زيارة شقة في الطابق $1 من برج SKY 180."]],
    [/^Bonjour, je souhaite une visite privée de SKY 180 \(étage (\d+)\)\.$/, ["Hello, I would like a private visit of SKY 180 (floor $1).", "Hola, me gustaría hacer una visita privada a SKY 180 (planta $1).", "Buongiorno, vorrei una visita privata di SKY 180 (piano $1).", "您好，我想预约参观SKY 180（$1层）。", "Olá, gostaria de fazer uma visita privada à SKY 180 (andar $1).", "مرحبًا، أودّ حجز زيارة خاصة لبرج SKY 180 (الطابق $1)."]],
    [/^Bonjour, je suis intéressé par : (.+) \((.+)\) à SKY 180\.$/, ["Hello, I am interested in: $1 ($2) at SKY 180.", "Hola, me interesa: $1 ($2) en SKY 180.", "Buongiorno, sono interessato a: $1 ($2) a SKY 180.", "您好，我对SKY 180的$1（$2）感兴趣。", "Olá, tenho interesse em: $1 ($2) na SKY 180.", "مرحبًا، أودّ الاستفسار عن $1 ($2) في برج SKY 180."]],
    [/^(.+), image (\d+) sur (\d+)$/, ["$1, image $2 of $3", "$1, imagen $2 de $3", "$1, immagine $2 di $3", "$1，第$2张，共$3张", "$1, imagem $2 de $3", "$1، الصورة $2 من $3"]],
    [/^([\d,–-]+) m²$/, ["$1 m²", "$1 m²", "$1 m²", "$1 m²", "$1 m²", "$1 م²"]]];
  var m = /[?&]lang=(\w\w)/.exec(location.search), v = m && L.indexOf(m[1]) >= 0 ? m[1] : '', s = '';
  try { s = localStorage.getItem('langue') || ''; if (v) localStorage.setItem('langue', v); } catch (e) {}
  if (!v) v = L.indexOf(s) >= 0 ? s : 'fr';
  var n = L.indexOf(v), H = document.documentElement;
  function adresse(u, l) { var x = new URL(u, location.href); if (l === 'fr') x.searchParams.delete('lang'); else x.searchParams.set('lang', l); return x.href; }
  if (n && !m) { try { history.replaceState(history.state, '', adresse(location.href, v)); } catch (e) {} }
  window.LANGUE = v;
  var norme = function (t) { return t.replace(/\s+/g, ' ').replace(/[’]/g, "'").trim(); };
  function tr(t) {
    if (!n) return t;
    var k = norme(t), r = D[k], i, x;
    if (!k) return t;
    if (r) return r[n - 1];
    for (i = 0; i < M.length; i++) if ((x = M[i][0].exec(k))) return M[i][1][n - 1].replace(/\$(\d)/g, function (_, g) { return tr(x[g]); });
    if (k.indexOf(' · ') > 0) return k.split(' · ').map(tr).join(' · ');
    if ((v === 'en' || v === 'zh' || v === 'ar') && /^[\d\s,×–m²]+$/.test(k)) return t.replace(/(\d),(\d)/g, '$1.$2');
    return t;
  }
  window.traduire = tr;
  if (n) {
    H.lang = v === 'zh' ? 'zh-CN' : v;
    /* arabe : page entière de droite à gauche si elle le demande (data-rtl) ; la visite 3D garde ses commandes en place, voir style.css */
    if (v === 'ar' && H.hasAttribute('data-rtl')) H.dir = 'rtl';
    var AT = ['aria-label', 'title', 'alt'];
    var texte = function (o) {
      var p = o.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
      if (p && p.closest && p.closest('[data-langue]')) return;
      var a = o.data, c = a.trim(); if (!c) return;
      var b = tr(c); if (b !== c) o.data = a.replace(c, function () { return b; });
    };
    var attr = function (e, a) { var x = e.getAttribute(a), y; if (x && (y = tr(x)) !== x) e.setAttribute(a, y); };
    var noeud = function (o) {
      if (o.nodeType === 3) return texte(o);
      if (o.nodeType !== 1) return;
      var w = document.createTreeWalker(o, 5), c = o;
      do { if (c.nodeType === 3) texte(c); else for (var i = 0; i < 3; i++) if (c.hasAttribute(AT[i])) attr(c, AT[i]); } while ((c = w.nextNode()));
    };
    new MutationObserver(function (l) {
      l.forEach(function (x) { if (x.type === 'childList') x.addedNodes.forEach(noeud); else if (x.type === 'attributes') attr(x.target, x.attributeName); else texte(x.target); });
    }).observe(H, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT });
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (n) {
      noeud(H);
      document.querySelectorAll('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (/^https:\/\/wa\.me\/\d+\?text=/.test(h)) { var u = new URL(h); a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(tr(u.searchParams.get('text'))); }
        else if (/^https:\/\/ridel-black\.github\.io\/okavi|^sky180\/$|^\.\.\/$/.test(h)) a.href = adresse(a.href, v);
      });
    }
    var z = document.querySelector('[data-langue]'); if (!z) return;
    var b = document.createElement('b'), q = document.createElement('select'); b.textContent = v === 'zh' ? '中' : v === 'ar' ? 'ع' : v.toUpperCase(); b.setAttribute('aria-hidden', 'true');
    q.setAttribute('aria-label', TITRES[n]);
    L.forEach(function (l, i) { var o = document.createElement('option'); o.value = l; o.textContent = NOMS[i]; o.lang = l; q.appendChild(o); });
    q.value = v; z.appendChild(b); z.appendChild(q);
    q.addEventListener('change', function () { try { localStorage.setItem('langue', q.value); } catch (e) {} location.assign(adresse(location.href, q.value)); });
    addEventListener('pageshow', function () { q.value = v; });
  });
})();
