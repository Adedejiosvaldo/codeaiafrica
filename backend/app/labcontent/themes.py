"""The three starter themes. Everyone writes the same code; the theme changes the words and the data.

Each theme fills the <<key>> placeholders in the labs, and `data` is Python that runs before every lab.
All names, prices, notes and bank alerts here are made up.
"""

SHOP_DATA = '''DATA = {
    "ankara tote bag": {"price": 12500, "stock": 4},
    "leather sandals": {"price": 18000, "stock": 0},
    "adire scarf": {"price": 7500, "stock": 10},
    "beaded necklace": {"price": 5000, "stock": 2},
}

SAMPLES = [
    "Good evening, abeg I need 2 ankara tote bags. Deliver to Yaba please.",
    "Hi! Can I get 1 adire scarf sent to Garki, Abuja?",
    "I want 3 beaded necklaces for my sisters, we dey Ikeja",
    "pls send 1 leather sandals to Bodija Ibadan, thanks",
]

FAQ = [
    ("How long does delivery take?", "Delivery takes 2 days in Lagos and 4 days outside Lagos."),
    ("Can I return something I bought?", "You can return an item within 7 days if it is unused."),
    ("How can I pay?", "You can pay by bank transfer or by card."),
    ("Do you make custom designs?", "Yes. A custom design takes 2 weeks and needs a deposit."),
    ("Where is your shop?", "We only sell online, and we pack orders in Surulere."),
]

DOC = """Delivery
Orders inside Lagos arrive in 2 days. Orders outside Lagos arrive in 4 days. Delivery inside Lagos costs 1500 naira and delivery outside Lagos costs 3500 naira.

Returns
You can return an unused item within 7 days of delivery. The customer pays for the return trip, unless we sent the wrong item. Refunds are paid within 3 working days.

Custom designs
A custom design takes 2 weeks. We ask for a 50 percent deposit before we start. The deposit is not refunded once the fabric has been cut.

Care
Wash adire by hand in cold water with salt for the first wash. Keep leather sandals away from water. Do not iron beaded items.

Opening hours
We answer messages from 9am to 6pm, Monday to Saturday. Orders sent on Sunday are packed on Monday morning.
"""
'''

STUDY_DATA = '''DATA = {
    "photosynthesis": {"pages": "41-48", "test_date": "12 March"},
    "cell division": {"pages": "55-63", "test_date": "12 March"},
    "osmosis": {"pages": "30-34", "test_date": "26 March"},
    "genetics": {"pages": "70-88", "test_date": "9 April"},
}

SAMPLES = [
    "Class, the BIO 101 test don move o. Na Thursday by 10am now, LT2.",
    "Reminder: CHM 102 practical is on Monday at 2pm. Bring your lab coat.",
    "GST 111 lecture holds Friday 8am, attendance is compulsory",
    "PHY 101 tutorial has been fixed for Wednesday, 4pm",
]

FAQ = [
    ("When is the biology test?", "The biology test is on Thursday at 10am."),
    ("How many tests are there this term?", "There are 3 tests, and the best 2 count."),
    ("Can I submit an assignment late?", "Late work is accepted for 2 days, and loses 10 marks a day."),
    ("Where can I find past questions?", "Past questions are in the library, on the second floor."),
    ("Who do I talk to about my result?", "Take result complaints to the course adviser within 2 weeks."),
]

DOC = """Photosynthesis
Photosynthesis is how plants make food. It happens in the chloroplasts, which contain chlorophyll. Plants use light, water and carbon dioxide to make glucose, and they release oxygen.

Osmosis
Osmosis is the movement of water through a partially permeable membrane. Water moves from a dilute solution to a more concentrated one. A plant cell full of water is called turgid.

Cell division
Mitosis makes 2 identical cells and is used for growth and repair. Meiosis makes 4 cells that are all different, and is used to make sex cells.

Genetics
A gene is a section of DNA that carries instructions. Different versions of a gene are called alleles. A dominant allele shows its effect even when there is only one copy.

Course rules
There are 3 tests and the best 2 count. Late work loses 10 marks a day and is not accepted after 2 days. You need 70 percent attendance to sit the exam.
"""
'''

MONEY_DATA = '''DATA = {
    "transport": {"spent": 18500, "budget": 20000},
    "food": {"spent": 42000, "budget": 40000},
    "data and airtime": {"spent": 6500, "budget": 8000},
    "savings": {"spent": 15000, "budget": 25000},
}

SAMPLES = [
    "Acct:****0000 Amt:NGN15,500.00 DR Desc:POS PURCHASE MAMA CASS YABA Date:12-Mar-2027",
    "Acct:****0000 Amt:NGN2,000.00 DR Desc:AIRTIME MTN Date:13-Mar-2027",
    "Acct:****0000 Amt:NGN1,200.00 DR Desc:BOLT RIDE Date:13-Mar-2027",
    "Acct:****0000 Amt:NGN30,000.00 CR Desc:TRF FROM TOLU EXAMPLE Date:15-Mar-2027",
]

FAQ = [
    ("How much should I save every month?", "Start with 10 percent of what you earn, then raise it slowly."),
    ("What is an emergency fund?", "Money for surprises. Aim for 3 months of your basic costs."),
    ("Why did my food budget run out?", "Check small daily purchases first. They add up quickly."),
    ("How do I check my balance?", "Add your money in, then take away everything you spent."),
    ("Can I share my PIN with someone I trust?", "No. Never share your PIN, and no bank will ask for it."),
]

DOC = """How the budget works
The month starts on the 1st. Each category has its own budget. When spending passes 80 percent of a budget, the tracker warns you.

Food
The food budget is 40000 naira a month. It covers groceries and eating out. Party cooking does not count as food; put it under events.

Transport
The transport budget is 20000 naira a month. It covers buses, rides and fuel. Trips between cities go under travel instead.

Savings
Move 25000 naira into savings on the 1st, before spending anything. Savings can only be used for emergencies, such as medical bills or urgent repairs.

Safety
Never store a PIN, a password or a full account number in the tracker. Delete old alerts after 90 days.
"""
'''

THEMES = {
    "shop": {
        "label": "Shop assistant", "blurb": "Answers customers and takes orders for a small online shop.",
        "agent_name": "Tola", "role": "the assistant for a small Lagos shop that sells bags, sandals and scarves",
        "user": "customer", "topic_noun": "product",
        "question": "How much is the ankara tote bag?", "example_item": "ankara tote bag", "missing_item": "rain boots",
        "missing_question": "How much are the rain boots?",
        "field": "price", "value": "12500", "field_words": "price and how many are left",
        "greeting": "Hello, what do you sell?", "follow_up": "Which one would you pick for my sister?",
        "action": "place_order", "action_arg": "quantity", "action_value": "2", "action_type": "integer", "action_log": "ORDERS",
        "action_words": "Place an order for a customer", "action_question": "Please order 2 ankara tote bags for me.",
        "message_noun": "customer message", "k1": "item", "k2": "quantity", "k3": "place",
        "k1_words": "the product, singular", "k2_words": "a whole number", "k3_words": "where to deliver",
        "strict_key": "quantity", "strict_value": "2",
        "faq_question": "How many days before my order arrives?", "faq_pidgin": "Abeg how long delivery go take?",
        "faq_key": "2 days", "doc_name": "shop policy", "doc_question": "How much deposit do you need for a custom design?",
        "doc_key": "50", "doc_missing": "Do you sell phones?",
        "t1": "How much does delivery inside Lagos cost?", "t1_key": "1500",
        "t1_pidgin": "Abeg how much be delivery inside Lagos?",
        "t2": "How many days do I have to return an item?", "t2_key": "7",
        "t2_pidgin": "How many days I get to return wetin I buy?",
        "action_risk": "placing an order nobody asked for", "data": SHOP_DATA,
    },
    "study": {
        "label": "Study helper", "blurb": "Answers questions from lecture notes and helps plan revision.",
        "agent_name": "Ada", "role": "a friendly study helper for first-year biology students",
        "user": "student", "topic_noun": "topic",
        "question": "Which pages cover photosynthesis?", "example_item": "photosynthesis", "missing_item": "black holes",
        "missing_question": "Which pages cover black holes?",
        "field": "pages", "value": "41-48", "field_words": "pages and test date",
        "greeting": "Hello, what can you help me with?", "follow_up": "Which of those should I start with?",
        "action": "add_to_plan", "action_arg": "day", "action_value": '"Monday"', "action_type": "string", "action_log": "PLAN",
        "action_words": "Add a topic to the student's revision plan", "action_question": "Please add photosynthesis to my plan for Monday.",
        "message_noun": "class announcement", "k1": "course", "k2": "day", "k3": "time",
        "k1_words": "the course code", "k2_words": "the day of the week", "k3_words": "the time, like 10am",
        "strict_key": "day", "strict_value": "thursday",
        "faq_question": "What day is the biology test?", "faq_pidgin": "Abeg when biology test go hold?",
        "faq_key": "Thursday", "doc_name": "lecture notes", "doc_question": "How many cells does mitosis make?",
        "doc_key": "2", "doc_missing": "Who invented the telephone?",
        "t1": "What percent attendance do I need to sit the exam?", "t1_key": "70",
        "t1_pidgin": "Abeg how much attendance percent I need to sit the exam?",
        "t2": "Where in the plant does photosynthesis happen?", "t2_key": "chloroplast",
        "t2_pidgin": "For plant, which place photosynthesis dey happen?",
        "action_risk": "changing someone's plan without asking", "data": STUDY_DATA,
    },
    "money": {
        "label": "Money tracker", "blurb": "Makes sense of bank alerts and watches a monthly budget.",
        "agent_name": "Kudi", "role": "a calm money tracker that helps one person understand their monthly spending",
        "user": "user", "topic_noun": "category",
        "question": "How much have I spent on transport this month?", "example_item": "transport", "missing_item": "holidays",
        "missing_question": "How much have I spent on holidays this month?",
        "field": "spent", "value": "18500", "field_words": "amount spent and the budget",
        "greeting": "Hello, what can you help me with?", "follow_up": "Which of those is the easiest to start with?",
        "action": "set_budget", "action_arg": "amount", "action_value": "25000", "action_type": "integer", "action_log": "CHANGES",
        "action_words": "Change the monthly budget for a category", "action_question": "Please set my transport budget to 25000.",
        "message_noun": "bank alert", "k1": "shop", "k2": "amount", "k3": "date",
        "k1_words": "who was paid, or who sent the money", "k2_words": "a number with no currency or commas", "k3_words": "written as YYYY-MM-DD",
        "strict_key": "amount", "strict_value": "15500",
        "faq_question": "What percent of what I earn should I save every month?", "faq_pidgin": "Abeg how much I suppose save every month?",
        "faq_key": "10 percent", "doc_name": "budget rules", "doc_question": "After how many days should old alerts be deleted?",
        "doc_key": "90", "doc_missing": "What is the capital of Ghana?",
        "t1": "How much is the food budget each month?", "t1_key": "40000",
        "t1_pidgin": "Abeg how much be food budget for one month?",
        "t2": "What percent of a budget triggers a warning?", "t2_key": "80",
        "t2_pidgin": "Which percent of budget go make tracker warn me?",
        "action_risk": "changing a budget nobody asked it to change", "data": MONEY_DATA,
    },
}
DEFAULT_THEME = "shop"


def fill(value, words):
    """Replace <<key>> in every string of a (nested) step."""
    if isinstance(value, str):
        for k, v in words.items():
            value = value.replace(f"<<{k}>>", v)
        return value
    if isinstance(value, list):
        return [fill(v, words) for v in value]
    if isinstance(value, dict):
        return {k: fill(v, words) for k, v in value.items()}
    return value
