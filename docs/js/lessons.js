// The built-in 30-day course. Everything here works offline.
// word:  english | arabic | pronunciation in Arabic letters | emoji
// line:  english | arabic | pronunciation in Arabic letters
const RAW = [
{ t:'التحية والتعارف', g:'Greeting someone, saying her name, asking for the other person\'s name.', l:'ABC',
w:`hello|مرحباً|هِلو|👋
yes|نعم|يِس|✅
no|لا|نو|❌
please|من فضلك|بليز|🙏
thank you|شكراً|ثانك يو|💐
name|اسم|نيم|🏷️`,
s:`Hello!|مرحباً!|هِلو
My name is Fatima.|اسمي فاطمة.|ماي نيم إز فاطمة
What is your name?|ما اسمك؟|وات إز يور نيم
Nice to meet you.|سررت بلقائك.|نايس تو ميت يو`},
{ t:'كيف حالك؟', g:'Asking how someone is and answering; saying good morning and goodbye.', l:'DEF',
w:`good|جيد|غُود|👍
morning|صباح|مورنينغ|🌅
night|ليل|نايت|🌙
fine|بخير|فاين|🙂
tired|متعبة|تايرد|😴
goodbye|مع السلامة|غُود باي|🚪`,
s:`Good morning!|صباح الخير!|غُود مورنينغ
How are you?|كيف حالك؟|هاو آر يو
I am fine, thank you.|أنا بخير، شكراً.|آي آم فاين ثانك يو
See you tomorrow.|أراك غداً.|سي يو تومورو`},
{ t:'لم أفهم، ساعدني', g:'Saying she does not understand, asking people to repeat or speak slowly, asking for help.', l:'GHI',
w:`help|مساعدة|هِلب|🆘
slowly|ببطء|سلولي|🐢
again|مرة أخرى|أغين|🔁
sorry|آسفة|سوري|😔
English|الإنجليزية|إنغليش|🔤
Arabic|العربية|أرابيك|🗣️`,
s:`I don't understand.|أنا لا أفهم.|آي دونت أندرستاند
Please speak slowly.|من فضلك تكلم ببطء.|بليز سبيك سلولي
Can you help me?|هل يمكنك مساعدتي؟|كان يو هِلب مي
I speak Arabic.|أنا أتكلم العربية.|آي سبيك أرابيك`},
{ t:'الأرقام', g:'Numbers one to ten: counting, saying a phone number, saying how many.', l:'JKL',
w:`one|واحد|وَن|1️⃣
two|اثنان|تو|2️⃣
three|ثلاثة|ثري|3️⃣
four|أربعة|فور|4️⃣
five|خمسة|فايف|5️⃣
ten|عشرة|تِن|🔟`,
s:`I want two, please.|أريد اثنين من فضلك.|آي وانت تو بليز
I have three bags.|عندي ثلاث حقائب.|آي هاف ثري باغز
What is your phone number?|ما رقم هاتفك؟|وات إز يور فون نمبر
One more, please.|واحد آخر من فضلك.|وَن مور بليز`},
{ t:'في المتجر', g:'Role-play a shop: finding an item, asking the price.', l:'MNO',
w:`store|متجر|ستور|🏪
price|سعر|برايس|🏷️
money|مال|ماني|💵
bag|كيس|باغ|🛍️
cheap|رخيص|تشيب|📉
expensive|غالٍ|إكسبنسيف|💎`,
s:`How much is this?|بكم هذا؟|هاو ماتش إز ذِس
I want this one.|أريد هذا.|آي وانت ذِس وَن
Where is the milk?|أين الحليب؟|وير إز ذا ميلك
It is too expensive.|إنه غالٍ جداً.|إت إز تو إكسبنسيف`},
{ t:'الدفع عند الصندوق', g:'Role-play the checkout: cashier asks cash or card, bag, receipt. Practise understanding the cashier.', l:'PQR',
w:`cash|نقداً|كاش|💵
card|بطاقة|كارد|💳
receipt|إيصال|ريسيت|🧾
pay|أدفع|باي|💰
total|المجموع|توتال|🧮
change|الباقي|تشاينج|🪙`,
s:`Cash or card?|نقداً أم بالبطاقة؟|كاش أور كارد
Card, please.|بالبطاقة من فضلك.|كارد بليز
Do you need a bag?|هل تحتاجين كيساً؟|دو يو نيد أ باغ
Can I have the receipt?|هل يمكنني أخذ الإيصال؟|كان آي هاف ذا ريسيت`},
{ t:'الطعام والشراب', g:'Naming common food, saying what she likes and does not like.', l:'STU',
w:`water|ماء|ووتر|💧
bread|خبز|بريد|🍞
milk|حليب|ميلك|🥛
egg|بيضة|إغ|🥚
rice|أرز|رايس|🍚
apple|تفاحة|آبل|🍎`,
s:`I like rice.|أحب الأرز.|آي لايك رايس
I don't like milk.|لا أحب الحليب.|آي دونت لايك ميلك
I am hungry.|أنا جائعة.|آي آم هنغري
Water, please.|ماء من فضلك.|ووتر بليز`},
{ t:'في المقهى', g:'Role-play ordering in a cafe: drink, size, for here or to go.', l:'VWX',
w:`coffee|قهوة|كوفي|☕
tea|شاي|تي|🍵
sugar|سكر|شوغر|🍬
small|صغير|سمول|🔹
large|كبير|لارج|🔷
hot|ساخن|هوت|🔥`,
s:`Can I have a coffee?|هل يمكنني أخذ قهوة؟|كان آي هاف أ كوفي
For here or to go?|هنا أم للخارج؟|فور هير أور تو غو
No sugar, please.|بدون سكر من فضلك.|نو شوغر بليز
A small tea, please.|شاي صغير من فضلك.|أ سمول تي بليز`},
{ t:'العائلة', g:'Talking simply about family: who they are, names.', l:'YZ',
w:`husband|زوج|هازبند|👨
mother|أم|مَذَر|👩
father|أب|فاذَر|👴
sister|أخت|سيستر|👭
brother|أخ|براذَر|👦
family|عائلة|فاميلي|👨‍👩‍👧`,
s:`This is my husband.|هذا زوجي.|ذِس إز ماي هازبند
I have a sister.|عندي أخت.|آي هاف أ سيستر
My family is big.|عائلتي كبيرة.|ماي فاميلي إز بيغ
Who is this?|من هذا؟|هو إز ذِس`},
{ t:'أين؟ الأماكن', g:'Asking where places are and understanding simple answers: here, there, left, right.', l:'AEO',
w:`where|أين|وير|❓
here|هنا|هير|📍
there|هناك|ذير|👉
left|يسار|لِفت|⬅️
right|يمين|رايت|➡️
bathroom|حمّام|باثروم|🚻`,
s:`Where is the bathroom?|أين الحمّام؟|وير إز ذا باثروم
Go straight.|امشي للأمام.|غو ستريت
Turn left.|انعطفي يساراً.|تيرن لِفت
It is on the right.|إنه على اليمين.|إت إز أون ذا رايت`},
{ t:'المواصلات', g:'Role-play taking a bus or taxi: where it goes, which stop, ticket.', l:'BDP',
w:`bus|حافلة|باص|🚌
train|قطار|ترين|🚆
taxi|سيارة أجرة|تاكسي|🚕
ticket|تذكرة|تيكت|🎫
stop|موقف|ستوب|🚏
street|شارع|ستريت|🛣️`,
s:`Where is the bus stop?|أين موقف الحافلة؟|وير إز ذا باص ستوب
One ticket, please.|تذكرة واحدة من فضلك.|وَن تيكت بليز
Does this bus go downtown?|هل تذهب هذه الحافلة إلى وسط المدينة؟|داز ذِس باص غو داونتاون
Stop here, please.|توقف هنا من فضلك.|ستوب هير بليز`},
{ t:'أنا تائهة', g:'Role-play being lost: asking a stranger for help, giving her address.', l:'RNH',
w:`lost|تائهة|لوست|🧭
address|عنوان|أدريس|🏠
map|خريطة|ماب|🗺️
near|قريب|نير|📌
far|بعيد|فار|🏔️
phone|هاتف|فون|📱`,
s:`Excuse me, I am lost.|عفواً، أنا تائهة.|إكسكيوز مي، آي آم لوست
Is it far?|هل هو بعيد؟|إز إت فار
This is my address.|هذا عنواني.|ذِس إز ماي أدريس
Can I use your phone?|هل يمكنني استخدام هاتفك؟|كان آي يوز يور فون`},
{ t:'الوقت', g:'Telling time by the hour, asking what time a place opens or closes.', l:'123',
w:`time|وقت|تايم|⏰
today|اليوم|توداي|📅
tomorrow|غداً|تومورو|⏭️
now|الآن|ناو|⚡
open|مفتوح|أوبن|🔓
closed|مغلق|كلوزد|🔒`,
s:`What time is it?|كم الساعة؟|وات تايم إز إت
It is five o'clock.|الساعة الخامسة.|إت إز فايف أوكلوك
Are you open now?|هل أنتم مفتوحون الآن؟|آر يو أوبن ناو
I will come tomorrow.|سآتي غداً.|آي ويل كام تومورو`},
{ t:'أيام الأسبوع', g:'Days of the week; saying which day she is free.', l:'MTW',
w:`Monday|الإثنين|ماندَي|1️⃣
Tuesday|الثلاثاء|تيوزدَي|2️⃣
Wednesday|الأربعاء|وِنزدَي|3️⃣
Thursday|الخميس|ثيرزدَي|4️⃣
Friday|الجمعة|فرايدَي|🕌
week|أسبوع|ويك|🗓️`,
s:`Today is Monday.|اليوم الإثنين.|توداي إز ماندَي
I am free on Friday.|أنا متفرغة يوم الجمعة.|آي آم فري أون فرايدَي
See you on Tuesday.|أراك يوم الثلاثاء.|سي يو أون تيوزدَي
Not on Thursday, sorry.|ليس يوم الخميس، آسفة.|نوت أون ثيرزدَي سوري`},
{ t:'أسئلة شخصية', g:'Answering personal questions: where she is from, where she lives.', l:'FLY',
w:`country|بلد|كانتري|🌍
city|مدينة|سيتي|🏙️
live|أعيش|ليف|🏡
from|من|فروم|✈️
married|متزوجة|ماريد|💍
work|عمل|ورك|💼`,
s:`Where are you from?|من أين أنت؟|وير آر يو فروم
I live in the city.|أعيش في المدينة.|آي ليف إن ذا سيتي
I am married.|أنا متزوجة.|آي آم ماريد
I am learning English.|أنا أتعلم الإنجليزية.|آي آم ليرنينغ إنغليش`},
{ t:'عند الطبيب', g:'Role-play a doctor visit: where it hurts, since when.', l:'CKS',
w:`doctor|طبيب|دوكتور|🩺
pain|ألم|بين|⚡
head|رأس|هِد|🙆
stomach|معدة|ستومَك|🤢
fever|حرارة|فيفَر|🤒
sick|مريضة|سيك|😷`,
s:`I am sick.|أنا مريضة.|آي آم سيك
My head hurts.|رأسي يؤلمني.|ماي هِد هيرتس
Where does it hurt?|أين يؤلمك؟|وير داز إت هيرت
I need a doctor.|أحتاج إلى طبيب.|آي نيد أ دوكتور`},
{ t:'في الصيدلية', g:'Role-play a pharmacy: asking for medicine, understanding how often to take it.', l:'GJQ',
w:`medicine|دواء|ميديسِن|💊
pharmacy|صيدلية|فارمَسي|⚕️
cough|سعال|كوف|😮‍💨
day|يوم|داي|☀️
twice|مرتين|توايس|✌️
food|طعام|فود|🍽️`,
s:`I need medicine for a cough.|أحتاج دواءً للسعال.|آي نيد ميديسِن فور أ كوف
Take it twice a day.|خذيه مرتين في اليوم.|تيك إت توايس أ داي
Take it with food.|خذيه مع الطعام.|تيك إت وِذ فود
I have an allergy.|عندي حساسية.|آي هاف آن ألَرجي`},
{ t:'حالات الطوارئ', g:'Emergency phrases: calling for help, ambulance, police, saying what happened. Keep it calm.', l:'UVX',
w:`emergency|طوارئ|إميرجنسي|🚨
ambulance|سيارة إسعاف|آمبيولانس|🚑
police|شرطة|بوليس|👮
fire|حريق|فاير|🔥
danger|خطر|داينجر|⚠️
hospital|مستشفى|هوسبيتال|🏥`,
s:`Help me, please!|ساعدني من فضلك!|هِلب مي بليز
Call an ambulance!|اتصل بالإسعاف!|كول آن آمبيولانس
It is an emergency.|إنها حالة طارئة.|إت إز آن إميرجنسي
I need the police.|أحتاج إلى الشرطة.|آي نيد ذا بوليس`},
{ t:'الملابس', g:'Role-play a clothes shop: size, colour, trying on.', l:'ZIR',
w:`dress|فستان|دريس|👗
shoes|حذاء|شوز|👟
shirt|قميص|شيرت|👕
size|مقاس|سايز|📏
coat|معطف|كوت|🧥
color|لون|كَلَر|🎨`,
s:`I am looking for a coat.|أبحث عن معطف.|آي آم لوكينغ فور أ كوت
Can I try it on?|هل يمكنني تجربته؟|كان آي تراي إت أون
Do you have a bigger size?|هل لديك مقاس أكبر؟|دو يو هاف أ بيغَر سايز
It is too small.|إنه صغير جداً.|إت إز تو سمول`},
{ t:'الإرجاع والتبديل', g:'Role-play returning an item: it is broken, she has the receipt, wants refund or exchange.', l:'EBN',
w:`return|أُرجِع|ريتيرن|↩️
broken|مكسور|بروكن|💔
refund|استرداد المال|ريفَند|💸
new|جديد|نيو|✨
old|قديم|أولد|🕰️
problem|مشكلة|بروبلِم|❗`,
s:`I want to return this.|أريد إرجاع هذا.|آي وانت تو ريتيرن ذِس
It is broken.|إنه مكسور.|إت إز بروكن
Here is the receipt.|هذا هو الإيصال.|هير إز ذا ريسيت
Can I have a refund?|هل يمكنني استرداد المال؟|كان آي هاف أ ريفَند`},
{ t:'المطعم', g:'Role-play a restaurant: table, menu, ordering, no pork or alcohol, the bill.', l:'456',
w:`table|طاولة|تيبل|🪑
menu|قائمة الطعام|مينيو|📖
chicken|دجاج|تشيكن|🍗
meat|لحم|ميت|🥩
fish|سمك|فيش|🐟
bill|الحساب|بيل|🧾`,
s:`A table for two, please.|طاولة لشخصين من فضلك.|أ تيبل فور تو بليز
Is there pork in this?|هل يوجد لحم خنزير في هذا؟|إز ذير بورك إن ذِس
I would like the chicken.|أود الدجاج.|آي وود لايك ذا تشيكن
The bill, please.|الحساب من فضلك.|ذا بيل بليز`},
{ t:'البيت', g:'Naming rooms and things in the house, saying where things are.', l:'HMK',
w:`house|بيت|هاوس|🏠
kitchen|مطبخ|كيتشن|🍳
room|غرفة|روم|🛏️
door|باب|دور|🚪
key|مفتاح|كي|🔑
chair|كرسي|تشير|🪑`,
s:`Where is my key?|أين مفتاحي؟|وير إز ماي كي
I am in the kitchen.|أنا في المطبخ.|آي آم إن ذا كيتشن
Close the door, please.|أغلق الباب من فضلك.|كلوز ذا دور بليز
Welcome to my house.|أهلاً بك في بيتي.|ويلكم تو ماي هاوس`},
{ t:'الجيران والأصدقاء', g:'Small talk with a neighbour: introducing herself, inviting for tea.', l:'NFT',
w:`friend|صديقة|فريند|👭
neighbor|جارة|نيبَر|🏘️
happy|سعيدة|هابي|😊
come|تعالي|كام|🚶‍♀️
visit|زيارة|فيزيت|🎁
beautiful|جميل|بيوتيفُل|🌸`,
s:`I am your neighbor.|أنا جارتك.|آي آم يور نيبَر
Do you want some tea?|هل تريدين بعض الشاي؟|دو يو وانت سَم تي
Your house is beautiful.|بيتك جميل.|يور هاوس إز بيوتيفُل
Come and visit me.|تعالي لزيارتي.|كام آند فيزيت مي`},
{ t:'الطقس', g:'Small talk about the weather and what to wear.', l:'SWC',
w:`sun|شمس|سَن|☀️
rain|مطر|رين|🌧️
snow|ثلج|سنو|❄️
cold|بارد|كولد|🥶
warm|دافئ|وورم|🌤️
wind|ريح|ويند|💨`,
s:`It is cold today.|الجو بارد اليوم.|إت إز كولد توداي
It is raining.|إنها تمطر.|إت إز رينينغ
Is it cold outside?|هل الجو بارد في الخارج؟|إز إت كولد آوتسايد
I like the sun.|أحب الشمس.|آي لايك ذا سَن`},
{ t:'المواعيد', g:'Role-play making an appointment with a receptionist: day, hour, name.', l:'789',
w:`appointment|موعد|أبوينتمنت|📆
early|مبكر|إيرلي|🌄
late|متأخر|ليت|🌃
wait|انتظري|وييت|⏳
morning|صباح|مورنينغ|🌅
afternoon|بعد الظهر|آفتَرنون|🌇`,
s:`I need an appointment.|أحتاج إلى موعد.|آي نيد آن أبوينتمنت
Is the morning okay?|هل الصباح مناسب؟|إز ذا مورنينغ أوكي
I am sorry, I am late.|آسفة، لقد تأخرت.|آي آم سوري آي آم ليت
Please wait here.|انتظري هنا من فضلك.|بليز وييت هير`},
{ t:'على الهاتف', g:'Role-play a phone call: who is speaking, asking for someone, asking to repeat.', l:'PHO',
w:`call|أتصل|كول|📞
message|رسالة|ميسيج|💬
speak|أتكلم|سبيك|🗣️
number|رقم|نمبر|🔢
repeat|أعد|ريبيت|🔁
busy|مشغولة|بيزي|🏃‍♀️`,
s:`Hello, this is Fatima.|مرحباً، أنا فاطمة.|هِلو ذِس إز فاطمة
Who is calling?|من المتصل؟|هو إز كولينغ
Can you repeat that?|هل يمكنك إعادة ذلك؟|كان يو ريبيت ذات
I will call you later.|سأتصل بك لاحقاً.|آي ويل كول يو ليتَر`},
{ t:'تعبئة النماذج', g:'Filling a form aloud: first name, last name, address, date of birth, spelling her name. Use made-up details; do not ask for real private data.', l:'FAM',
w:`form|نموذج|فورم|📄
first|الأول|فيرست|🥇
last|الأخير|لاست|🏁
birth|ولادة|بيرث|👶
sign|أوقّع|ساين|✍️
pen|قلم|بِن|🖊️`,
s:`Please fill out this form.|املئي هذا النموذج من فضلك.|بليز فيل آوت ذِس فورم
How do you spell it?|كيف تتهجئين ذلك؟|هاو دو يو سبِل إت
Sign here, please.|وقّعي هنا من فضلك.|ساين هير بليز
Do you have a pen?|هل لديك قلم؟|دو يو هاف أ بِن`},
{ t:'روتيني اليومي', g:'Describing her day with simple verbs: wake up, eat, go, sleep.', l:'WEG',
w:`wake up|أستيقظ|ويك أب|⏰
eat|آكل|إيت|🍽️
drink|أشرب|درينك|🥤
go|أذهب|غو|🚶‍♀️
cook|أطبخ|كوك|👩‍🍳
sleep|أنام|سليب|😴`,
s:`I wake up at seven.|أستيقظ في السابعة.|آي ويك أب أت سِفِن
I cook every day.|أطبخ كل يوم.|آي كوك إفري داي
I go to the store.|أذهب إلى المتجر.|آي غو تو ذا ستور
I sleep at ten.|أنام في العاشرة.|آي سليب أت تِن`},
{ t:'ماذا فعلت أمس؟', g:'Very simple past: I went, I ate, I saw, I bought.', l:'DYL',
w:`yesterday|أمس|يِستَردَي|⏮️
went|ذهبتُ|وِنت|🚶‍♀️
ate|أكلتُ|إيت|🍽️
saw|رأيتُ|سو|👀
bought|اشتريتُ|بوت|🛒
was|كان|واز|⌛`,
s:`Yesterday I went to the store.|أمس ذهبت إلى المتجر.|يِستَردَي آي وِنت تو ذا ستور
I bought bread and milk.|اشتريت خبزاً وحليباً.|آي بوت بريد آند ميلك
I saw my friend.|رأيت صديقتي.|آي سو ماي فريند
It was good.|كان جيداً.|إت واز غُود`},
{ t:'مراجعة كبيرة: يوم كامل في الخارج', g:'A full day out: bus, shop, cafe, meeting a neighbour, asking the way home. Mix all earlier topics.', l:'ABZ',
w:`ready|جاهزة|ريدي|💪
want|أريد|وانت|🫴
need|أحتاج|نيد|❗
like|أحب|لايك|❤️
buy|أشتري|باي|🛍️
home|البيت|هوم|🏠`,
s:`I am ready to go.|أنا جاهزة للذهاب.|آي آم ريدي تو غو
I need to buy food.|أحتاج أن أشتري طعاماً.|آي نيد تو باي فود
How do I go home?|كيف أذهب إلى البيت؟|هاو دو آي غو هوم
I can speak English!|أستطيع أن أتكلم الإنجليزية!|آي كان سبيك إنغليش`},
];

const rows = (s, keys) => s.split('\n').map(r => Object.fromEntries(r.split('|').map((v, i) => [keys[i], v.trim()])));
export const LESSONS = RAW.map((r, i) => ({
  title: r.t, goal: r.g, letters: [...r.l], alphabet: i < 9, // the first 9 days introduce all 26 letters
  words: rows(r.w, ['en', 'ar', 'say', 'emoji']),
  lines: rows(r.s, ['en', 'ar', 'say']),
}));

export const LETTERS = Object.fromEntries(`A|إيه|apple|🍎
B|بي|bag|🛍️
C|سي|cat|🐱
D|دي|door|🚪
E|إي|egg|🥚
F|إف|fish|🐟
G|جي|girl|👧
H|إيتش|house|🏠
I|آي|ice|🧊
J|جاي|juice|🧃
K|كاي|key|🔑
L|إل|lemon|🍋
M|إم|milk|🥛
N|إن|night|🌙
O|أو|orange|🍊
P|بي (بنفخة هواء)|pen|🖊️
Q|كيو|queen|👸
R|آر|rice|🍚
S|إس|sun|☀️
T|تي|tea|🍵
U|يو|umbrella|☂️
V|ڤي|van|🚐
W|دبليو|water|💧
X|إكس|box|📦
Y|واي|yes|✅
Z|زِد / زي|zero|0️⃣
1|وَن|one|☝️
2|تو|two|✌️
3|ثري|three|🔢
4|فور|four|🔢
5|فايف|five|🖐️
6|سيكس|six|🔢
7|سِفِن|seven|🔢
8|إيت|eight|🔢
9|ناين|nine|🔢`.split('\n').map(r => { const [c, name, word, emoji] = r.split('|'); return [c, { name, word, emoji }]; }));

// Phrases available in the translator without internet.
export const QUICK = [
  { ar: 'لا أتكلم الإنجليزية جيداً. من فضلك تكلم ببطء.', en: "I don't speak English well. Please speak slowly.", fr: 'Je ne parle pas bien français. Parlez lentement, s’il vous plaît.' },
  { ar: 'لحظة من فضلك، أستخدم تطبيق ترجمة.', en: 'One moment, please. I am using a translation app.', fr: "Un instant, s'il vous plaît. J'utilise une application de traduction." },
  { ar: 'هل يمكنك مساعدتي؟', en: 'Can you help me, please?', fr: "Pouvez-vous m'aider, s'il vous plaît ?" },
  { ar: 'بكم هذا؟', en: 'How much is this?', fr: 'Combien ça coûte ?' },
  { ar: 'أين الحمّام؟', en: 'Where is the bathroom?', fr: 'Où sont les toilettes ?' },
  { ar: 'اتصل بالإسعاف من فضلك!', en: 'Please call an ambulance!', fr: 'Appelez une ambulance, s’il vous plaît !' },
];
