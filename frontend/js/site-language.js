const siteLanguages = {
    ru: { locale: 'ru-RU', currency: 'RUB' },
    en: { locale: 'en-US', currency: 'USD' },
    zh: { locale: 'zh-CN', currency: 'CNY' },
    ja: { locale: 'ja-JP', currency: 'JPY' },
    kk: { locale: 'kk-KZ', currency: 'KZT' },
};

const siteLanguage = (() => {
    const query = new URLSearchParams(location.search).get('lang');
    if (Object.hasOwn(siteLanguages, query)) return query;
    try {
        const saved = localStorage.getItem('stroybaza-language');
        return Object.hasOwn(siteLanguages, saved) ? saved : 'ru';
    } catch { return 'ru'; }
})();
const { locale: siteLocale, currency: siteCurrency } = siteLanguages[siteLanguage];

const englishText = new Map(`
Войдите, чтобы завершить перенос корзины.|Sign in to finish importing the cart.
Фасовка недоступна.|Pack size unavailable.
Лимит на один товар — 999.|Limit of 999 per product.
кг|kg
Мешков|Bags
Бесплатно|Free
Доставка бесплатная.|Free delivery.
Статус заказа уже изменился.|Order status already changed.
Изменить статус заказа?|Change order status?
Отменить заказ и вернуть товары на склад?|Cancel order and return items to stock?
Заказ отменён.|Order cancelled.
Отменить заказ|Cancel order
Завершить|Complete
Статус|Status
Выполнен|Completed
Отменён|Cancelled
Оформлен|Placed
Пароль длиннее 72 байт.|Password exceeds 72 bytes.
Выберите другой пароль.|Choose a different password.
Текущий пароль неверен.|Incorrect current password.
Все сеансы завершены. Войдите снова.|Signed out everywhere. Sign in again.
Выйти на всех устройствах?|Sign out everywhere?
Выйти на всех устройствах|Sign out everywhere
Сеансы|Sessions
После смены пароля потребуется войти заново на всех устройствах.|Changing your password signs you out on all devices.
Сменить пароль|Change password
Повторите пароль|Repeat password
Новый пароль|New password
Текущий пароль|Current password
Смена пароля|Password change
Дата регистрации|Joined
Избранное|Favorites
Личный кабинет|My account
Кабинет|Account
Электронная почта|Email
Сообщение|Message
Имя|Name
Дата|Date
Товары|Products
Получение|Fulfillment
Записей пока нет.|No records yet.
Показать ещё|Show more
Сообщения|Messages
Заказы|Orders
Управление|Admin
Товары перенесены.|Cart imported.
Не удалось перенести товары. Повторите попытку.|Import failed. Try again.
Часть товаров недоступна. Проверьте количество в корзине.|Some items are unavailable. Check your cart.
Перенести товары из браузера|Import guest cart
Недостаточно товара на складе. Проверьте количество в корзине.|Insufficient stock. Check the quantities in your cart.
Недостаточно товара на складе или превышен лимит 999.|Insufficient stock or the limit of 999 was exceeded.
Недостаточно товара на складе.|Insufficient stock.
Нет в наличии|Out of stock
В наличии|In stock
Чтобы оформить заказ, войдите в аккаунт.|Sign in to place your order.
СтройБаза|StroyBaza
Главная|Home
Каталог|Catalog
Корзина|Cart
Контакты|Contact
Войти|Sign in
Выйти|Sign out
Меню|Menu
Главное меню|Main navigation
Основная навигация|Main navigation
Логотип СтройБаза|StroyBaza logo
© 2026 СтройБаза. Все права защищены.|© 2026 StroyBaza. All rights reserved.
Надежные стройматериалы с точным расчетом|Building materials with accurate estimates
Мы помогаем рассчитать точное количество материалов по площади и объему, чтобы вы не переплачивали за излишки.|Estimate how much material you need before you buy.
Рассчитать расход|Estimate materials
О магазине|About the store
СтройБаза — магазин строительных материалов для ремонта квартир, дач и небольших строек. Мы работаем в Москве и собрали в каталоге то, что чаще всего нужно на объекте: сухие смеси, краски и грунтовки, напольные покрытия, кирпич, гипсокартон, утеплитель и крепёж.|StroyBaza is a Moscow building supply store for home renovations and small construction projects. We stock dry mixes, paint, primer, flooring, bricks, drywall, insulation and fasteners.
Главная проблема ремонта — купить слишком мало или слишком много. Поэтому на сайте есть калькулятор: вы вводите площадь стен и толщину слоя, а он считает, сколько материала понадобится, сколько это мешков и во сколько обойдётся покупка.|Enter the wall area and coat thickness to estimate the weight, number of bags and cost.
Цены в каталоге можно посмотреть в рублях, долларах, евро и юанях. Курс берётся с сайта Банка России и обновляется при каждом открытии страницы.|Catalog prices are available in rubles, US dollars, euros and yuan using Bank of Russia exchange rates.
Популярные товары|Popular products
Смотреть всё|Browse all
Как сделать заказ|How to order
Выберите материал|Choose a material
В каталоге отфильтруйте товары по категории и отсортируйте по цене, чтобы быстро найти подходящий вариант.|Filter the catalog by category and sort by price to find what you need.
Посчитайте количество|Estimate the quantity
Введите площадь и толщину слоя в калькуляторе. Он покажет расход в килограммах, число мешков и стоимость.|Enter the area and thickness to see the weight in kilograms, the number of bags and the cost.
Соберите заказ|Prepare your order
Добавьте товары в корзину, проверьте количество и итоговую сумму перед оформлением.|Add items to your cart and review the quantities and total before placing your order.
Где нас найти|Find us
Написать нам|Contact us
Каталог стройматериалов|Building materials catalog
Фильтры и сортировка|Filters and sorting
Поиск по названию|Search by name
Например, цемент|For example, cement
Только избранное|Favorites only
Категория:|Category
Все|All
Сухие смеси|Dry mixes
Лакокрасочные|Paints and coatings
Напольные покрытия|Flooring
Прочее|Other
Сортировка:|Sort by
По умолчанию|Default
По возрастанию цены|Price: low to high
По убыванию цены|Price: high to low
Применить|Apply
Валюта цен:|Display currency
Рубли (RUB)|Russian rubles (RUB)
Доллары США (USD)|US dollars (USD)
Евро (EUR)|Euros (EUR)
Юани (CNY)|Chinese yuan (CNY)
Иены (JPY)|Japanese yen (JPY)
Тенге (KZT)|Kazakhstani tenge (KZT)
Все товары|All products
В этой категории пока нет товаров.|There are no products in this category.
Загружаем товары…|Loading products…
Повторить загрузку|Retry
По выбранным условиям ничего не найдено.|No products match your filters.
Отметьте товары значком закладки, чтобы увидеть их здесь.|Bookmark products to see them here.
Загружаем курсы валют ЦБ РФ…|Loading Bank of Russia exchange rates…
Не удалось загрузить курсы. Цены в рублях.|Exchange rates are unavailable. Prices are shown in rubles.
Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте ещё раз.|Could not reach the server. Check your internet connection and try again.
Не удалось загрузить товары. Проверьте подключение к интернету и попробуйте ещё раз.|Could not load products. Check your internet connection and try again.
Добавить закладки из этого браузера в избранное аккаунта?|Add bookmarks from this browser to your account?
Добавить|Add
Не сейчас|Not now
В корзину|Add to cart
Добавить в корзину|Add to cart
Добавлено ✓|Added ✓
Закладки из браузера добавлены в избранное аккаунта.|Bookmarks were added to your account.
Не удалось загрузить избранное. Обновите страницу.|Could not load favorites. Reload the page.
Не удалось перенести все закладки. Попробуйте ещё раз.|Could not import all bookmarks. Try again.
Не удалось изменить избранное. Обновите страницу и попробуйте снова.|Could not update favorites. Reload the page and try again.
Карточка товара|Product details
Загрузка товара…|Loading product…
Описание и характеристики|Description and specifications
Товар не указан.|Select a product from the catalog.
Товар не найден|Product not found
Корзина и расчет|Cart and calculator
Корзина и калькулятор материалов|Cart and materials calculator
Выбранные товары|Items in your cart
Регистрация|Register
Ваша корзина пуста. Добавьте материалы из каталога.|Your cart is empty. Add materials from the catalog.
Перейти в каталог|Browse the catalog
Товар|Product
Цена|Price
Количество|Quantity
Сумма|Subtotal
Итоговая сумма:|Total
Оформить заказ|Place order
Мои заказы|My orders
Заказов пока нет.|You have no orders yet.
Загружаем корзину…|Loading your cart…
Калькулятор расхода по площади|Plaster calculator
Рассчитайте необходимое количество штукатурки (расход: 10 кг на 1 м² при слое 1 см, мешок 30 кг по 400 ₽).|Estimate plaster using 10 kg per m² for a 1 cm coat. Each 30 kg bag costs 400 RUB.
Площадь стен (м²):|Wall area (m²)
Толщина слоя (см):|Coat thickness (cm)
Рассчитать|Calculate
Пример расчёта|Worked example
Площадь стен|Wall area
, толщина слоя|, coat thickness
Расход штукатурки: 10 м² × 10 кг/м² =|Plaster needed: 10 m² × 10 kg/m² =
100 кг ÷ 30 кг ≈ 3,33 мешка. Округляем вверх до|100 kg ÷ 30 kg ≈ 3.33 bags. Round up to
4 мешков|4 bags
Рассчитать по примеру|Run the example
Результат расчета появится здесь.|Your estimate will appear here.
Как получен результат:|How this was calculated
Мешки продаются целыми, поэтому количество округляется вверх: небольшой запас лучше нехватки.|Bags are sold whole, so the estimate rounds up.
Исправьте ошибки в форме, чтобы получить расчёт.|Correct the highlighted fields to see the estimate.
Войти, чтобы добавить штукатурку|Sign in to add plaster
Штукатурка сейчас недоступна в каталоге.|Plaster is currently unavailable.
Вернуть|Undo
Подтверждение заказа|Confirm your order
Итого:|Total
Получение заказа|Fulfillment
Получение|Fulfillment
Самовывоз|Pickup
Доставка|Delivery
Адрес доставки|Delivery address
Москва, ул. Примерная, д. 10|10 Example Street, Moscow
Суммы заказа и калькулятора указаны в рублях.|Order totals and calculator estimates are shown in rubles.
Отмена|Cancel
Подтвердить заказ|Confirm order
Оформляем…|Placing your order…
Посмотреть заказ|View order
Когда|When
Оплата|Payment
Оплата при получении.|Pay on receipt.
При получении|On receipt
Часы работы|Opening hours
Ориентировочно со следующего рабочего дня|Estimated availability from the next business day
Ориентировочно через 1–3 рабочих дня|Estimated delivery in 1–3 business days
Пн–Пт 9:00–20:00, Сб–Вс 10:00–18:00|Mon–Fri 9:00–20:00, Sat–Sun 10:00–18:00
Пн-Пт: 9:00 - 20:00, Сб-Вс: 10:00 - 18:00|Mon–Fri 9:00–20:00, Sat–Sun 10:00–18:00
Адрес|Address
Адрес:|Address
г. Москва, ул. Строителей, д. 15, офис 204|15 Stroiteley Street, office 204, Moscow
Укажите город, улицу и номер дома.|Enter a city, street and building number.
Способ получения и оплата для этого заказа не указаны.|Fulfillment and payment details are unavailable for this order.
Состав пуст.|There are no items in this order.
Не удалось загрузить состав заказа.|Could not load order details.
Количество обновлено с сервера. Проверьте корзину перед заказом.|Quantities have been refreshed. Review your cart before ordering.
Стройте с умом, считайте точно!|Build smart and plan accurately.
Наши реквизиты|Store details
Телефон:|Phone
Режим работы:|Opening hours
Доставка и оплата|Delivery and payment
Загружаем условия получения…|Loading fulfillment details…
Адрес доставки указывается при оформлении заказа.|Enter the delivery address at checkout.
Не удалось загрузить условия. Обновите страницу, чтобы повторить попытку.|Could not load fulfillment details. Reload the page to try again.
Форма обратной связи|Feedback form
Ваше имя:|Your name
Сообщение:|Message
После подтверждения заказ появится в разделе «Мои заказы».|Once confirmed, your order will appear under “My orders”.
Отправить|Send
Отправляем…|Sending…
Спасибо! Ваше сообщение принято.|Thank you! We received your message.
Не удалось отправить сообщение. Попробуйте ещё раз.|Could not send your message. Please try again.
Введите имя длиной от 2 до 60 символов.|Enter a name between 2 and 60 characters.
Сообщение должно быть не длиннее 2000 символов.|Your message must be 2000 characters or fewer.
Введите пароль.|Enter your password.
Проверьте данные в форме.|Check the information you entered.
Не удалось войти. Попробуйте ещё раз.|Could not log in. Please try again.
Не удалось создать аккаунт. Попробуйте ещё раз.|Could not create an account. Please try again.
Электронная почта:|Email:
Пример обращения|Example message
Здравствуйте! Хочу оштукатурить стены площадью 24 м². Слой будет около 1 см. Сколько мешков гипсовой штукатурки по 30 кг понадобится? Можно ли заказать доставку?|Hello! I need to plaster 24 m² of wall with a 1 cm coat. How many 30 kg bags will I need? Is delivery available?
Чтобы уточнить расход, укажите материал, площадь и толщину слоя.|Include the material, area and coat thickness to get a useful estimate.
Вход|Sign in
Вход в личный кабинет|Sign in to your account
Войдите, чтобы видеть свою корзину и оформлять заказы.|Sign in to view your cart and place orders.
Пароль:|Password
Нет аккаунта?|New here?
Зарегистрироваться|Create an account
Создайте аккаунт — корзина и заказы сохранятся за вами.|Create an account to save your cart and orders.
Новый аккаунт|New account
Пароль (не короче 6 символов):|Password (at least 6 characters)
Повторите пароль:|Confirm password
Создать аккаунт|Create account
Уже есть аккаунт?|Already have an account?
Имя слишком короткое.|Your name is too short.
Введите корректный email.|Enter a valid email address.
Пароль короче 6 символов.|Enter at least 6 password characters.
Пароли не совпадают.|Passwords do not match.
Введите ваше имя.|Enter your name.
Имя может содержать только буквы, пробел и дефис (не меньше двух символов).|Use at least two characters. Letters, spaces and hyphens are allowed.
Введите email.|Enter your email address.
Введите email в формате name@example.ru.|Enter an email address such as name@example.com.
Напишите сообщение.|Enter a message.
Требуется вход|Sign in required
Неверный email или пароль|Incorrect email or password
Пользователь не найден|User not found
Корзина пуста|Your cart is empty
Позиция не найдена|Item not found
Заказ не найден|Order not found
В корзине может быть не более 999 единиц товара|You can add up to 999 units of an item.
Цемент М500|M500 cement
Кирпич красный|Red brick
Ламинат дуб|Oak laminate
Краска интерьерная|Interior paint
Гипсокартон Кнауф|Knauf drywall
Штукатурка гипсовая|Gypsum plaster
Плитка керамическая|Ceramic tile
Утеплитель минвата|Mineral wool insulation
Саморезы по дереву|Wood screws
Клей плиточный|Tile adhesive
Грунтовка глубокая|Deep-penetrating primer
Профиль металлический|Metal channel
Цемент М400|M400 cement
Кирпич облицовочный|Facing brick
Ламинат берёза|Birch laminate
Эмаль алкидная|Alkyd enamel
М500|M500
М400|M400
М150|M150
ПН-27|PN-27
~15 кг на 1 м² при слое 1 см|About 15 kg per m² for a 1 cm coat
Не удалось загрузить курсы. Цены показаны в рублях.|Exchange rates are unavailable. Prices are shown in rubles.
Удалить|Remove
Высококачественный портландцемент для фундаментных работ, стяжек и кладки.|Portland cement for foundations, screeds and masonry.
Керамический полнотелый кирпич для кладки стен и печей.|Solid ceramic brick for walls and masonry heaters.
Ламинированная доска 32 класса с текстурой дуба.|Class 32 laminate with an oak finish.
Акриловая краска для стен и потолков, моющаяся.|Washable acrylic paint for walls and ceilings.
Влагостойкий гипсокартонный лист 2500×1200×12,5 мм.|Moisture-resistant drywall sheet, 2500 × 1200 × 12.5 mm.
Гипсовая штукатурка для ручного выравнивания стен.|Gypsum plaster for leveling walls by hand.
Керамическая плитка для пола и стен, бежевая.|Beige ceramic floor and wall tile.
Минеральная вата для утепления стен и перегородок.|Mineral wool for insulating walls and partitions.
Саморезы чёрные фосфатированные 3,5×35 мм, 1000 шт.|Black phosphate-coated screws, 3.5 × 35 mm, 1,000 per pack.
Плиточный клей для внутренних и наружных работ.|Tile adhesive for indoor and outdoor use.
Грунтовка глубокого проникновения для стен и полов.|Deep-penetrating primer for walls and floors.
Профиль ПН-27 для монтажа гипсокартона.|PN-27 channel for drywall installation.
Портландцемент общестроительного назначения.|General-purpose Portland cement.
Облицовочный кирпич с гладкой поверхностью.|Smooth facing brick.
Ламинированная доска 33 класса, текстура берёзы.|Class 33 laminate with a birch finish.
Алкидная эмаль для дерева и металла.|Alkyd enamel for wood and metal.
Марка|Grade
Вес|Weight
Расход|Coverage
Производитель|Manufacturer
Евроцемент|Eurocement
Размер|Dimensions
Марка прочности|Strength grade
Толщина|Thickness
Класс|Class
Площадь упаковки|Area per pack
Объём|Volume
Основа|Base
Акрил|Acrylic
Класс износостойкости|Wear rating
Площадь|Area
В упаковке|Pack size
Длина|Length
Тип|Type
Цвет|Color
Терракотовый|Terracotta
Белый|White
м²|m²
мешок|bag
шт.|unit
лист|sheet
рулон|roll
уп.|pack
канистра|canister
`.trim().split('\n').map(line => line.split('|')));

const regionalLanguageIndex = { zh: 0, ja: 1, kk: 2 }[siteLanguage];
const regionalText = new Map(`
Войдите, чтобы завершить перенос корзины.|请登录以完成合并。|ログインして統合を完了してください。|Себетті біріктіру үшін кіріңіз.
Фасовка недоступна.|包装规格不可用。|この容量はありません。|Қаптама қолжетімсіз.
Лимит на один товар — 999.|每种商品限999件。|上限は999個です。|Шегі — 999.
кг|千克|kg|кг
Мешков|袋数|袋数|Қап саны
Бесплатно|免费|無料|Тегін
Доставка бесплатная.|免费配送。|送料無料。|Жеткізу тегін.
Статус заказа уже изменился.|订单状态已更改。|注文状況は変更済みです。|Тапсырыс күйі өзгерді.
Изменить статус заказа?|更改订单状态？|注文状況を変更しますか？|Тапсырыс күйін өзгертесіз бе?
Отменить заказ и вернуть товары на склад?|取消订单并退回库存？|注文をキャンセルして在庫に戻しますか？|Тапсырысты тоқтатып, тауарды қоймаға қайтарасыз ба?
Заказ отменён.|订单已取消。|キャンセルしました。|Тапсырыс тоқтатылды.
Отменить заказ|取消订单|注文をキャンセル|Тапсырыстан бас тарту
Завершить|完成|完了にする|Аяқтау
Статус|状态|状態|Күйі
Выполнен|已完成|完了|Орындалды
Отменён|已取消|キャンセル済み|Бас тартылды
Оформлен|已下单|受付済み|Қабылданды
Пароль длиннее 72 байт.|密码超过72字节。|72バイトを超えています。|Құпиясөз 72 байттан асады.
Выберите другой пароль.|请选择其他密码。|別のパスワードを選んでください。|Басқа құпиясөз таңдаңыз.
Текущий пароль неверен.|当前密码错误。|現在のパスワードが違います。|Қазіргі құпиясөз қате.
Все сеансы завершены. Войдите снова.|请重新登录。|再ログインしてください。|Қайта кіріңіз.
Выйти на всех устройствах?|退出所有设备？|全端末からログアウトしますか？|Барлық құрылғыдан шығасыз ба?
Выйти на всех устройствах|退出所有设备|全端末からログアウト|Барлық құрылғыдан шығу
Сеансы|会话|セッション|Сеанстар
После смены пароля потребуется войти заново на всех устройствах.|修改密码后需在所有设备上重新登录。|変更後は全端末で再ログインが必要です。|Барлық құрылғыда қайта кіру қажет.
Сменить пароль|更改密码|パスワードを変更|Құпиясөзді ауыстыру
Повторите пароль|再次输入密码|パスワードの確認|Құпиясөзді қайталаңыз
Новый пароль|新密码|新しいパスワード|Жаңа құпиясөз
Текущий пароль|当前密码|現在のパスワード|Қазіргі құпиясөз
Смена пароля|修改密码|パスワード変更|Құпиясөзді өзгерту
Дата регистрации|注册日期|登録日|Тіркелген күні
Избранное|收藏夹|お気に入り|Таңдаулылар
Личный кабинет|个人中心|マイページ|Жеке кабинет
Кабинет|账户|アカウント|Кабинет
Электронная почта|邮箱|メール|Электрондық пошта
Сообщение|消息|メッセージ|Хабарлама
Имя|姓名|名前|Аты
Дата|日期|日付|Күні
Товары|商品|商品|Тауарлар
Получение|取货|受け取り|Алу
Записей пока нет.|暂无记录。|記録なし。|Жазбалар жоқ.
Показать ещё|显示更多|もっと見る|Тағы көрсету
Сообщения|消息|メッセージ|Хабарламалар
Заказы|订单|注文|Тапсырыстар
Управление|管理|管理|Басқару
Товары перенесены.|已导入。|統合しました。|Тауарлар қосылды.
Не удалось перенести товары. Повторите попытку.|导入失败，请重试。|再試行してください。|Қайталап көріңіз.
Часть товаров недоступна. Проверьте количество в корзине.|部分商品缺货，请检查购物车。|一部の商品は在庫切れです。カートをご確認ください。|Кейбір тауарлар жоқ. Себетті тексеріңіз.
Перенести товары из браузера|导入购物车|カートを統合|Себетті біріктіру
Недостаточно товара на складе. Проверьте количество в корзине.|库存不足，请检查购物车。|在庫不足です。数量を確認してください。|Қор жеткіліксіз. Себеттегі санын тексеріңіз.
Недостаточно товара на складе или превышен лимит 999.|库存不足或超过999的限制。|在庫不足または上限999を超えています。|Қор жеткіліксіз немесе 999 шегінен асты.
Недостаточно товара на складе.|库存不足。|在庫が不足しています。|Қоймада тауар жеткіліксіз.
Нет в наличии|缺货|在庫切れ|Таусылды
В наличии|库存|在庫|Қоймада
Чтобы оформить заказ, войдите в аккаунт.|请登录后下单。|注文するにはログインしてください。|Тапсырыс беру үшін кіріңіз.
СтройБаза|StroyBaza|StroyBaza|СтройБаза
Главная|首页|ホーム|Басты бет
Каталог|商品目录|カタログ|Каталог
Корзина|购物车|カート|Себет
Контакты|联系方式|お問い合わせ|Байланыс
Войти|登录|ログイン|Кіру
Выйти|退出|ログアウト|Шығу
Меню|菜单|メニュー|Мәзір
Главное меню|主导航|メインナビゲーション|Негізгі мәзір
Основная навигация|主导航|メインナビゲーション|Негізгі мәзір
Надежные стройматериалы с точным расчетом|精选建材，精准估算|建材選びと正確な使用量の見積もり|Құрылыс материалдары мен дәл есеп
Мы помогаем рассчитать точное количество материалов по площади и объему, чтобы вы не переплачивали за излишки.|购买前估算所需材料用量。|購入前に必要な材料の量を見積もれます。|Сатып алмас бұрын қажетті материал мөлшерін есептеңіз.
Рассчитать расход|估算用量|使用量を計算|Шығынды есептеу
О магазине|关于商店|店舗について|Дүкен туралы
Популярные товары|热门商品|人気商品|Танымал тауарлар
Смотреть всё|查看全部|すべて見る|Барлығын көру
Как сделать заказ|如何下单|注文方法|Тапсырыс беру жолы
Выберите материал|选择材料|材料を選ぶ|Материалды таңдаңыз
Посчитайте количество|估算数量|必要量を計算|Мөлшерін есептеңіз
Соберите заказ|准备订单|注文内容を確認|Тапсырысты дайындаңыз
Где нас найти|门店地址|店舗所在地|Біздің мекенжай
Написать нам|联系我们|問い合わせる|Бізге жазыңыз
Каталог стройматериалов|建筑材料目录|建材カタログ|Құрылыс материалдарының каталогы
Фильтры и сортировка|筛选与排序|絞り込みと並べ替え|Сүзгілеу және сұрыптау
Поиск по названию|按名称搜索|商品名で検索|Атауы бойынша іздеу
Например, цемент|例如：水泥|例：セメント|Мысалы, цемент
Только избранное|仅显示收藏|お気に入りのみ|Тек таңдаулылар
Категория:|类别|カテゴリー|Санат
Все|全部|すべて|Барлығы
Сухие смеси|干混料|粉体材料|Құрғақ қоспалар
Лакокрасочные|油漆和涂料|塗料|Бояулар
Напольные покрытия|地面材料|床材|Еден жабындары
Прочее|其他|その他|Басқа
Сортировка:|排序|並べ替え|Сұрыптау
По умолчанию|默认|標準|Әдепкі
По возрастанию цены|价格从低到高|価格の安い順|Бағасы өсу ретімен
По убыванию цены|价格从高到低|価格の高い順|Бағасы кему ретімен
Применить|应用|適用|Қолдану
Валюта цен:|显示货币|表示通貨|Баға валютасы
Рубли (RUB)|俄罗斯卢布 (RUB)|ロシアルーブル (RUB)|Рубль (RUB)
Доллары США (USD)|美元 (USD)|米ドル (USD)|АҚШ доллары (USD)
Евро (EUR)|欧元 (EUR)|ユーロ (EUR)|Еуро (EUR)
Юани (CNY)|人民币 (CNY)|人民元 (CNY)|Юань (CNY)
Иены (JPY)|日元 (JPY)|日本円 (JPY)|Иена (JPY)
Тенге (KZT)|哈萨克斯坦坚戈 (KZT)|カザフスタンテンゲ (KZT)|Теңге (KZT)
Все товары|全部商品|すべての商品|Барлық тауарлар
Загружаем товары…|正在加载商品…|商品を読み込み中…|Тауарлар жүктелуде…
Повторить загрузку|重试|再試行|Қайта жүктеу
По выбранным условиям ничего не найдено.|没有符合条件的商品。|条件に一致する商品はありません。|Сүзгіге сай тауар табылмады.
Отметьте товары значком закладки, чтобы увидеть их здесь.|收藏商品后即可在这里查看。|お気に入りに登録した商品がここに表示されます。|Тауарды осы жерден көру үшін таңдаулыларға қосыңыз.
Загружаем курсы валют ЦБ РФ…|正在加载汇率…|為替レートを読み込み中…|Валюта бағамдары жүктелуде…
Не удалось загрузить курсы. Цены в рублях.|无法加载汇率，价格以卢布显示。|為替レートを取得できません。価格はルーブルで表示します。|Бағамдар жүктелмеді. Бағалар рубльмен көрсетіледі.
Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте ещё раз.|无法连接到服务器。请检查网络连接后重试。|サーバーに接続できません。インターネット接続を確認して、もう一度お試しください。|Серверге қосылу мүмкін болмады. Интернет байланысын тексеріп, қайталап көріңіз.
Не удалось загрузить товары. Проверьте подключение к интернету и попробуйте ещё раз.|无法加载商品。请检查网络连接后重试。|商品を読み込めません。インターネット接続を確認して、もう一度お試しください。|Тауарлар жүктелмеді. Интернет байланысын тексеріп, қайталап көріңіз.
Не удалось загрузить курсы. Цены показаны в рублях.|无法加载汇率，价格以卢布显示。|為替レートを取得できません。価格はルーブルで表示します。|Бағамдар жүктелмеді. Бағалар рубльмен көрсетіледі.
В корзину|加入购物车|カートに入れる|Себетке қосу
Добавить в корзину|加入购物车|カートに入れる|Себетке қосу
Добавлено ✓|已添加 ✓|追加済み ✓|Қосылды ✓
Добавить закладки из этого браузера в избранное аккаунта?|将此浏览器中的收藏添加到账户吗？|このブラウザーのお気に入りをアカウントに追加しますか？|Браузердегі таңдаулыларды аккаунтқа қосасыз ба?
Добавить|添加|追加|Қосу
Не сейчас|暂不|後で|Қазір емес
Карточка товара|商品详情|商品詳細|Тауар туралы
Загрузка товара…|正在加载商品…|商品を読み込み中…|Тауар жүктелуде…
Описание и характеристики|说明和规格|説明と仕様|Сипаттама және сипаттамалар
Корзина и расчет|购物车和用量估算|カートと使用量計算|Себет және есептеу
Корзина и калькулятор материалов|购物车与材料计算器|カートと材料計算機|Себет және материал калькуляторы
Выбранные товары|购物车商品|カート内の商品|Себеттегі тауарлар
Регистрация|注册|新規登録|Тіркелу
Ваша корзина пуста. Добавьте материалы из каталога.|购物车为空，请从目录添加商品。|カートは空です。カタログから商品を追加してください。|Себет бос. Каталогтан тауар қосыңыз.
Перейти в каталог|浏览目录|カタログを見る|Каталогқа өту
Товар|商品|商品|Тауар
Цена|价格|価格|Баға
Количество|数量|数量|Саны
Сумма|小计|小計|Сома
Итоговая сумма:|合计|合計|Жалпы сома
Итого:|合计|合計|Барлығы
Оформить заказ|结算|注文手続き|Тапсырыс беру
Подтверждение заказа|确认订单|注文の確認|Тапсырысты растау
Подтвердить заказ|确认下单|注文を確定|Тапсырысты растау
Отмена|取消|キャンセル|Бас тарту
Мои заказы|我的订单|注文履歴|Менің тапсырыстарым
Заказов пока нет.|暂无订单。|注文はまだありません。|Әзірге тапсырыс жоқ.
Посмотреть заказ|查看订单|注文を見る|Тапсырысты көру
Получение заказа|收货方式|受取方法|Алу тәсілі
Получение|收货方式|受取方法|Алу тәсілі
Самовывоз|自提|店頭受取|Өзі алып кету
Доставка|配送|配送|Жеткізу
Адрес доставки|配送地址|配送先住所|Жеткізу мекенжайы
Оплата|付款|お支払い|Төлем
При получении|收货时付款|受取時払い|Алған кезде
Оплата при получении.|收货时付款。|お支払いは受取時です。|Төлем тауарды алған кезде.
Суммы заказа и калькулятора указаны в рублях.|订单和用量估算金额以卢布显示。|注文金額と見積額はルーブル表示です。|Тапсырыс пен калькулятор сомалары рубльмен көрсетіледі.
Калькулятор расхода по площади|抹灰用量计算器|石こうプラスターの使用量計算|Сылақ шығынының калькуляторы
Площадь стен (м²):|墙面面积（m²）|壁の面積（m²）|Қабырға ауданы (м²)
Толщина слоя (см):|涂层厚度（cm）|塗り厚（cm）|Қабат қалыңдығы (см)
Рассчитать|计算|計算する|Есептеу
Пример расчёта|计算示例|計算例|Есептеу мысалы
Рассчитать по примеру|运行示例|例で計算する|Мысал бойынша есептеу
Результат расчета появится здесь.|估算结果将显示在这里。|計算結果がここに表示されます。|Есептеу нәтижесі осында көрсетіледі.
Как получен результат:|计算步骤|計算手順|Есептеу жолы
Доставка и оплата|配送与付款|配送とお支払い|Жеткізу және төлем
Наши реквизиты|门店信息|店舗情報|Дүкен деректері
Адрес:|地址|住所|Мекенжай
Адрес|地址|住所|Мекенжай
Телефон:|电话|電話|Телефон
Режим работы:|营业时间|営業時間|Жұмыс уақыты
Форма обратной связи|反馈表单|お問い合わせフォーム|Кері байланыс нысаны
Ваше имя:|姓名|お名前|Атыңыз
Сообщение:|留言|メッセージ|Хабарлама
После подтверждения заказ появится в разделе «Мои заказы».|确认后，订单将显示在「我的订单」中。|確定すると、「注文履歴」に注文が表示されます。|Растағаннан кейін тапсырыс «Менің тапсырыстарым» бөлімінде көрсетіледі.
Отправить|发送|送信|Жіберу
Отправляем…|正在发送…|送信中…|Жіберіліп жатыр…
Спасибо! Ваше сообщение принято.|谢谢！我们已收到您的留言。|ありがとうございます。メッセージを受け付けました。|Рақмет! Хабарламаңыз қабылданды.
Не удалось отправить сообщение. Попробуйте ещё раз.|留言发送失败，请重试。|メッセージを送信できませんでした。もう一度お試しください。|Хабарлама жіберілмеді. Қайталап көріңіз.
Введите имя длиной от 2 до 60 символов.|请输入 2 至 60 个字符的姓名。|名前を2〜60文字で入力してください。|2–60 таңбадан тұратын есімді енгізіңіз.
Сообщение должно быть не длиннее 2000 символов.|留言不能超过 2000 个字符。|メッセージは2000文字以内で入力してください。|Хабарлама 2000 таңбадан аспауы керек.
Введите пароль.|请输入密码。|パスワードを入力してください。|Құпиясөзді енгізіңіз.
Проверьте данные в форме.|请检查表单中的信息。|入力内容を確認してください。|Нысандағы деректерді тексеріңіз.
Не удалось войти. Попробуйте ещё раз.|登录失败，请重试。|ログインできませんでした。もう一度お試しください。|Кіру мүмкін болмады. Қайталап көріңіз.
Не удалось создать аккаунт. Попробуйте ещё раз.|无法创建账户，请重试。|アカウントを作成できませんでした。もう一度お試しください。|Аккаунт ашылмады. Қайталап көріңіз.
Электронная почта:|电子邮箱：|メールアドレス：|Электрондық пошта:
Введите email.|请输入电子邮箱。|メールアドレスを入力してください。|Электрондық пошта мекенжайын енгізіңіз.
Введите email в формате name@example.ru.|请输入有效的电子邮箱地址，例如 name@example.com。|name@example.com のようなメールアドレスを入力してください。|name@example.com үлгісіндегі электрондық пошта мекенжайын енгізіңіз.
Пример обращения|留言示例|問い合わせ例|Хабарлама мысалы
Вход|登录|ログイン|Кіру
Вход в личный кабинет|登录账户|アカウントにログイン|Аккаунтқа кіру
Пароль:|密码|パスワード|Құпиясөз
Нет аккаунта?|没有账户？|アカウントをお持ちでない方|Аккаунтыңыз жоқ па?
Зарегистрироваться|创建账户|新規登録|Тіркелу
Новый аккаунт|新账户|新規アカウント|Жаңа аккаунт
Пароль (не короче 6 символов):|密码（至少 6 个字符）|パスワード（6文字以上）|Құпиясөз (кемінде 6 таңба)
Повторите пароль:|确认密码|パスワード（確認）|Құпиясөзді қайталаңыз
Создать аккаунт|创建账户|アカウントを作成|Аккаунт ашу
Уже есть аккаунт?|已有账户？|アカウントをお持ちの方|Аккаунтыңыз бар ма?
Цемент М500|M500 水泥|M500 セメント|М500 цементі
Кирпич красный|红砖|赤レンガ|Қызыл кірпіш
Ламинат дуб|橡木纹复合地板|オーク調ラミネート床材|Емен түсті ламинат
Краска интерьерная|室内涂料|内装塗料|Ішкі әрлеу бояуы
Гипсокартон Кнауф|可耐福石膏板|クナウフ石こうボード|Knauf гипсокартоны
Штукатурка гипсовая|石膏抹灰砂浆|石こうプラスター|Гипс сылағы
Плитка керамическая|陶瓷砖|セラミックタイル|Керамикалық плитка
Утеплитель минвата|矿棉保温材料|鉱物ウール断熱材|Минералды мақта
Саморезы по дереву|木螺钉|木ねじ|Ағаш бұрандалары
Клей плиточный|瓷砖胶|タイル接着剤|Плитка желімі
Грунтовка глубокая|深层渗透底漆|浸透性プライマー|Терең сіңетін астар
Профиль металлический|金属型材|金属チャンネル|Металл профиль
Цемент М400|M400 水泥|M400 セメント|М400 цементі
Кирпич облицовочный|饰面砖|化粧レンガ|Қаптау кірпіші
Ламинат берёза|桦木纹复合地板|バーチ調ラミネート床材|Қайың түсті ламинат
Эмаль алкидная|醇酸磁漆|アルキドエナメル|Алкид эмалі
`.trim().split('\n').map(line => {
    const [key, ...translations] = line.split('|');
    return [key, translations[regionalLanguageIndex]];
}));

const regionalPatterns = {
    zh: ['找到商品：$1', '$1 件商品', '俄罗斯央行汇率 · $1', '订单 #$1', '加入购物车（$1 袋）'],
    ja: ['商品数：$1', '$1 点', 'ロシア中銀の為替レート · $1', '注文 #$1', '$1 袋をカートに入れる'],
    kk: ['Табылған тауарлар: $1', 'Тауар саны: $1', 'Ресей Орталық банкінің бағамдары · $1', '№$1 тапсырыс', 'Себетке қосу ($1 қап)'],
}[siteLanguage];
const regionalPatternsByText = [
    /^Найдено товаров: (\d+)$/,
    /^Позиций: (\d+)$/,
    /^Курсы ЦБ РФ на (.+)$/,
    /^Заказ №(\d+)$/,
    /^Добавить в корзину \((\d+) шт\.\)$/,
];

function translate(text) {
    if (siteLanguage === 'ru') return text;
    return text.replace(/^(\s*)(.*?)(\s*)$/s, (_, before, raw, after) => {
        let value = regionalText.get(raw);
        if (!value && regionalPatterns) {
            const index = regionalPatternsByText.findIndex(pattern => pattern.test(raw));
            if (index >= 0) value = raw.replace(regionalPatternsByText[index], regionalPatterns[index]);
        }
        value ||= englishText.get(raw);
        if (!value && raw.includes(' · ')) value = raw.split(' · ').map(translate).join(' · ');
        if (!value && raw.includes(' × ')) {
            const match = raw.match(/^(.+) × (\d+)$/);
            if (match) value = translate(match[1]) + ' × ' + match[2];
        }
        if (!value) {
            const patterns = [
                [/^В избранное: (.+)$/, (_, name) => 'Bookmark ' + translate(name)],
                [/^(Увеличить|Уменьшить) количество: (.+)$/, (_, action, name) => (action === 'Увеличить' ? 'Increase ' : 'Decrease ') + translate(name) + ' quantity'],
                [/^(Количество|Удалить): (.+)$/, (_, action, name) => (action === 'Количество' ? 'Quantity: ' : 'Remove ') + translate(name)],
                [/^Удалить$/, 'Remove'],
                [/^за мешок (.+)$/, (_, weight) => 'per ' + translate(weight) + ' bag'],
                [/^за (.+)$/, (_, unit) => 'per ' + translate(({ 'штуку': 'шт.', 'упаковку': 'уп.' })[unit] || unit)],
                [/^Введите (площадь|толщина слоя) числом\.$/, (_, field) => field === 'площадь' ? 'Enter a numeric wall area.' : 'Enter a numeric coat thickness.'],
                [/^(Площадь|Толщина слоя) должна быть от (.+) до (.+) (м²|см)\.$/, (_, field, min, max, unit) => (field === 'Площадь' ? 'Wall area' : 'Coat thickness') + ' must be between ' + min + ' and ' + max + ' ' + (unit === 'м²' ? 'm²' : 'cm') + '.'],
                [/^Суммы заказа и калькулятора указаны в рублях\.$/, 'Order totals and calculator estimates are shown in rubles.'],
                [/^Корзина и калькулятор материалов$/, 'Cart and materials calculator'],
                [/^Не удалось (загрузить товары|загрузить подборку|изменить количество|удалить|вернуть товар|загрузить условия заказа|связаться с сервером)[.:]?(?: (.*))?$/, (_, operation, detail) => {
                    const actions = {
                        'загрузить товары': 'load products', 'загрузить подборку': 'load popular products',
                        'изменить количество': 'update the quantity', 'удалить': 'remove the item',
                        'вернуть товар': 'restore the item', 'загрузить условия заказа': 'load checkout options',
                        'связаться с сервером': 'connect to the server',
                    };
                    return 'Could not ' + actions[operation] + (detail ? ': ' + translate(detail) : '.');
                }],
                [/^«(.+)» — удалено из корзины\.$/, (_, name) => translate(name) + ' was removed from your cart.'],
                [/^Товар не найден: (.+)$/, (_, detail) => 'Product not found: ' + translate(detail)],
                [/^Пользователь с таким email уже существует$/, 'An account already uses this email address.'],
                [/^Найдено товаров: (\d+)$/, 'Products found: $1'],
                [/^Позиций: (\d+)$/, 'Items: $1'],
                [/^Курсы ЦБ РФ на (.+)$/, 'Bank of Russia rates on $1'],
                [/^Заказ №(\d+)$/, 'Order #$1'],
                [/^Заказ №(\d+) оформлен\.$/, 'Order #$1 placed.'],
                [/^Заказ №(\d+) оформлен на сумму (.+)\. Спасибо!$/, 'Order #$1 placed for $2. Thank you!'],
                [/^Добавить в корзину \((\d+) шт\.\)$/, 'Add $1 bags to cart'],
                [/^Добавлено в корзину: (\d+) шт\.$/, 'Added to cart: $1 bags.'],
                [/^Сообщение слишком короткое: нужно минимум (\d+) символов\.$/, 'Enter at least $1 characters.'],
            ];
            const pattern = patterns.find(([regex]) => regex.test(raw));
            value = pattern ? raw.replace(...pattern) : raw;
        }
        if (value === raw && /^[\d~≈.,\s×/²]+[а-яё]/i.test(raw)) {
            value = raw.replace(/кг/g, 'kg').replace(/мм/g, 'mm').replace(/см/g, 'cm')
                .replace(/м²/g, 'm²').replace(/(?<=\d\s)м\b/u, 'm')
                .replace(/(?<=\d\s)л/g, 'L').replace(/шт\./g, 'pcs')
                .replace(/при 1 cm/g, 'at 1 cm').replace(/мешок/g, 'bag');
        }
        return before + value + after;
    });
}

function initSiteLanguage() {
    document.documentElement.lang = siteLanguage;
    const field = document.getElementById('site-language');
    field.value = siteLanguage;
    field.addEventListener('change', () => {
        const url = new URL(location.href);
        try {
            localStorage.setItem('stroybaza-language', field.value);
            url.searchParams.delete('lang');
        } catch {
            url.searchParams.set('lang', field.value);
        }
        location.assign(url.href);
    });
    if (siteLanguage === 'ru') return;
    const attributes = ['aria-label', 'alt', 'placeholder', 'title', 'data-label'];
    function translateNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            if (!node.parentElement?.closest('script, style, textarea, [data-user-text]')) {
                const translated = translate(node.data);
                if (translated !== node.data) node.data = translated;
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            for (const attr of attributes) {
                if (!node.hasAttribute(attr)) continue;
                const current = node.getAttribute(attr);
                const translated = translate(current);
                if (translated !== current) node.setAttribute(attr, translated);
            }
            if (node.matches('input[type="submit"]')) node.value = translate(node.value);
            for (const child of node.childNodes) translateNode(child);
        }
    }
    function translateTitle() {
        const title = document.title.split(' | ').map(translate).join(' | ');
        if (title !== document.title) document.title = title;
    }
    translateTitle();
    translateNode(document.body);
    new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'characterData' || record.type === 'attributes') translateNode(record.target);
            else record.addedNodes.forEach(translateNode);
        }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: attributes });
    new MutationObserver(translateTitle).observe(document.querySelector('title'), { childList: true, subtree: true, characterData: true });
}

document.addEventListener('DOMContentLoaded', initSiteLanguage);
