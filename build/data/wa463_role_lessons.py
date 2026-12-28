#!/usr/bin/env python3
"""wave463 (27/12/26): six role lessons for the Avenue Academy, and their place in the 60-day role trainings.

Steel (27/12/26): "it may be worth adding trainings that I recently made in the hub to the 60 days for role specific
responsiblities - think of some new ones if needed", then "Go for the new trainings - put effort in ensuring the
trainings are accurate".

Every statement below was checked on 27/12/26 against the live Hub page (the release notes inside it and the button
names), the volunteer's own page (c/index.html), the guides count-form and run-a-serving, the lesson "How the HR centre
works" (233) and app_config (big_gift_thanks, receipt_auto_online, mail_mode). Sources per lesson are in SOURCES.

Run: python3 build/data/wa463_role_lessons.py > build/data/wa463_role_lessons.sql
Data only: no page change. The lessons join no Learning Avenue, so nobody's finished avenue reopens.
"""
import json, sys

def ch(t, i, *blocks): return {"t": t, "id": i, "blocks": list(blocks)}
def lead(x): return {"type": "lead", "text": x}
def p(x): return {"type": "p", "text": x}
def h(x): return {"type": "h", "text": x}
def ul(*items): return {"type": "list", "items": list(items)}
def steps(*pairs): return {"type": "steps", "items": [{"t": a, "d": b} for a, b in pairs]}
def cards(*rows): return {"type": "cards", "items": [{"t": a, "d": b, "icon": c} for a, b, c in rows]}
def stages(*rows): return {"type": "stages", "items": [{"t": a, "d": b, "tone": c} for a, b, c in rows]}
def note(tone, x, t=None): return {"type": "callout", "tone": tone, "t": t, "text": x}
def q(question, answers, correct, why): return {"q": question, "a": answers, "c": correct, "why": why}

LESSONS = []

# ---------------------------------------------------------------- 1. Program Builder
LESSONS.append(dict(
    key="lesson:program-builder", title="Program Builder: reading the dashboard and running the forms",
    category="Operations", minutes=8, xp=30,
    description="What each number on the Program Builder dashboard means and where it comes from, and how to keep the four serving forms right.",
    body={"v": 1, "summary": "The dashboard's numbers and their sources, the four forms and who can change them, and the other three tabs.",
      "chapters": [
        ch("What Program Builder is", "what",
           lead("Program Builder is where we see who we serve and what they, our volunteers and our community leads tell us."),
           p("Open it from Apps. It is for the Program Development and operations teams; if it does not open for you, ask an admin for access."),
           cards(("Dashboard", "The numbers for a period and a city, ready to print for the board or a funder.", "sparkle"),
                 ("Forms", "The four forms of a serving, with their questions.", "flag"),
                 ("Programs and KPIs", "The three programs and their indicators.", "shield"),
                 ("Improvements and Library", "What we heard and what we did about it; the team's guides and plans.", "people"))),
        ch("Reading the dashboard", "dash",
           lead("Start with the period and the city. Every number on the page follows them."),
           ul("**The period**: the last 12 months unless you change it. Our fiscal year runs October to September.",
              "**The city**: Montreal, Toronto or both.",
              "**Print or save as PDF** prints the page by itself, for the board or a funder."),
           h("Where each number comes from"),
           ul("**People served** (with age, sex, Indigenous or not, and the kind of meal): the count, tapped at each serving.",
              "**Needs and barriers heard, clothing given, the meal and service ratings**: the community leads' conversations and debrief.",
              "**Volunteer experience**: the survey every volunteer gets after a serving.",
              "**Every serving** is listed in a table, and **what people said** is quoted below it.",
              "**Cost per meal**: each serving of the last four months with its budget, what was spent, the meals and the cost per meal."),
           note("warn", "People served is only as good as the count. A serving that nobody counted on the day is filled in afterwards from memory, so check that every serving has someone set to keep the count.", "A number to protect"),
           p("The page also offers four ready questions that open Ask the Hub. Its answers come from the count's own data.")),
        ch("The four forms", "forms",
           lead("Forms holds the four forms of a serving: The count, Conversations, the Community lead debrief and the Volunteer survey."),
           ul("**The count** shows live on the day: who is counting, the total so far and the answers to each question. It refreshes every 10 seconds while the tab is open.",
              "Each form's **questions** can be edited here, in English and in French. You can add a question with its choices, and switch a question on or off.",
              "Age, sex, Indigenous and meal keep their list of choices, because the dashboard and past reports are built on them.",
              "A choice that people have already answered with can be reworded, never removed."),
           p("The Program Development team, team leads and admins can change the questions. The same four forms are in the CRM under Forms, in the group Program surveys: one list, two doors."),
           note("tip", "Volunteers and community leads fill these in on their own Welfare Avenue page, not here. To see what one of them sees, open the serving in the Volunteer Manager, Itinerary tab, and press See their page.")),
        ch("The other tabs", "rest",
           ul("**Programs and KPIs**: the three programs and their indicators. The Hub fills the ones it counts; enter the others once a month.",
              "**Improvements**: an issue, the action, its owner and its status. Keep the statuses current: it is our \"you said, we did\".",
              "**Library**: the Program Development drive, read every night: guides, plans, role descriptions and partnership templates."),
           note("try", "Open Program Builder, set the period to this fiscal year and find the last serving in the table. Does it have a count?", "Try it"))],
      "quiz": {"pass": 0.75, "questions": [
        q("Where does People served on the dashboard come from?", ["The team leader's estimate after the serving", "The count, tapped at each serving", "The number of meals cooked"], 1, "People served, with age, sex, Indigenous or not and the meal, comes from the count."),
        q("You want to remove a choice that volunteers have already answered with. What can you do?", ["Remove it", "Reword it, but not remove it", "Nothing at all"], 1, "A choice that has answers can be reworded, never removed, so past reports still add up."),
        q("How often do you enter the indicators the Hub cannot count itself?", ["Once a month", "After every serving", "Once a year"], 0, "The Hub fills the indicators it counts; the others take a value once a month."),
        q("Where do volunteers fill in their survey?", ["In Program Builder", "On their own Welfare Avenue page", "In a Google Form"], 1, "The forms are filled in on each person's own page; Program Builder is where the questions and the answers live.")]}}))

# ---------------------------------------------------------------- 2. Community lead at a serving
LESSONS.append(dict(
    key="lesson:community-lead-serving", title="Community lead at a serving: the count, conversations and the debrief",
    category="Operations", minutes=7, xp=30,
    description="What a community lead records at a serving and when: who keeps the count, the Conversations form, the debrief, and the volunteers' survey.",
    body={"v": 1, "summary": "Who counts, how conversations are recorded without names, the debrief, and the survey every volunteer gets.",
      "chapters": [
        ch("Your page", "page",
           lead("Everything you fill in is on your own Welfare Avenue page: the link you were sent when you were put on the serving."),
           p("Read the briefing on your page, then confirm. Your forms are listed there, each with Open once it is time:"),
           ul("**The count**: opens an hour before the serving starts.",
              "**Conversations**: opens an hour before the serving starts.",
              "**Your community lead debrief**: opens an hour after the serving starts.")),
        ch("Who keeps the count", "count",
           lead("One person counts, so nobody is counted twice."),
           ul("If a **Program data coordinator** is on the roster, they keep the count and you are free to talk with people.",
              "No coordinator? A community lead counts. With two or more community leads, operations gives The count to one and Conversations to the others. Agree before the day who does what.",
              "Nobody free? Operations can give the count to a server. The team leader's page always has the count as well."),
           p("The count is one tap for each person we serve, during the serving. The meals show on the event and in our totals straight away."),
           note("warn", "If a serving has no count, the Hub asks the next morning in the operations channel and in #program-development. Check the number with whoever was there before it is entered.", "No count that day")),
        ch("Conversations", "talk",
           lead("Conversations is one short record after each conversation with a person we serve: what they told you."),
           ul("**No names, ever.** Nothing in the form identifies a person, and nobody's phone number is taken.",
              "You tap what you heard, and you can type or dictate a note.",
              "Questions about phones and how people find services are asked in conversation only. Anyone can skip them.",
              "Your taps wait on your phone if the signal drops.",
              "**Get help with conversations** gives the form to a teammate, so two of you can record."),
           note("tip", "Greet people, learn names and have real conversations first. Record after the conversation, not during it.")),
        ch("Close the day", "close",
           steps(("Count the clothing that is left", "It goes in your debrief, with what was there at the start."),
                 ("Fill in your debrief", "On your page: clothing counted, needs heard, how the meal and the serving went. It takes a few minutes."),
                 ("Remind the volunteers about their survey", "Everyone gets a two-minute survey by text after the serving. It is also on their own page, an hour after the serving starts.")),
           note("try", "Open your page for your next serving and find your three forms. If one is missing, tell operations before the day.", "Try it"))],
      "quiz": {"pass": 0.75, "questions": [
        q("Two community leads and a Program data coordinator are on the roster. Who keeps the count?", ["Both community leads", "The Program data coordinator", "Whoever arrives first"], 1, "The coordinator keeps the count so the community leads can talk with people. One person only counts."),
        q("What do you record about the person in the Conversations form?", ["Their name and phone number", "What they told you, with no name", "Their photo"], 1, "No names, ever: one short anonymous record per conversation."),
        q("When does your debrief open?", ["The day before", "An hour after the serving starts", "A week later"], 1, "The debrief and the volunteers' survey open an hour after the serving starts."),
        q("How do the volunteers get their survey?", ["By text after the serving, and on their own page", "On paper at the table", "They do not get one"], 0, "Everyone gets it by text; it is also on their page. Remind the team to answer it.")]}}))

# ---------------------------------------------------------------- 3. The storage unit
LESSONS.append(dict(
    key="lesson:storage-inventory", title="The storage unit: inventory and the storage check",
    category="Operations", minutes=6, xp=30,
    description="How the Montreal storage unit's stock is kept in the Volunteer Manager: codes and labels, taking out, adding and counting, low-stock alerts, and the team leader's check after a serving.",
    body={"v": 1, "summary": "The Inventory page, what a first count unlocks, alerts and activity, and the storage check after each serving.",
      "chapters": [
        ch("Where the stock lives", "where",
           lead("The Montreal storage unit's stock is in the Volunteer Manager, under Inventory."),
           p("Every item has a ten-digit code and a printable QR label. On a phone, scan the label or type the code, then choose what happened:"),
           cards(("Take out", "You are taking some for a serving.", "flag"),
                 ("Add stock", "Something was bought or donated.", "sparkle"),
                 ("Count", "You counted what is on the shelf.", "shield")),
           note("info", "This is the Montreal storage unit. Toronto has no inventory in the Hub yet.")),
        ch("The first count", "first",
           lead("An item shows Count needed until someone counts it at the storage unit."),
           ul("Nothing can be taken out of an item before its first count.",
              "An item with no unit shows Unit needed: say whether it is counted in boxes, packs or pieces.",
              "After that, each item reads In stock, Low stock or Out of stock.")),
        ch("Alerts and activity", "alerts",
           ul("Give an item a **low-stock number**. Low and out-of-stock items show under Alerts and as a badge on Inventory.",
              "**Activity** keeps every change with who made it. The last change can be undone, and Activity exports to a spreadsheet file.",
              "**Print labels** prints the QR labels in sheets of up to 48.",
              "**Previous inventory table** is one click away, for the older In and Reorder notes."),
           note("warn", "The Hub does not message anyone when stock runs low. Look at Alerts when you plan a serving.", "Nobody is pinged")),
        ch("The storage check", "check",
           lead("Once the equipment is back, the team leader does the storage check on their own page: what is missing or needs restocking."),
           ul("One check per serving. If it is filled in twice, the latest answer counts.",
              "What the check reports shows in the Inventory as a Reorder note that says it came from the check.",
              "A later check clears only the notes a check wrote, never a note the team typed."),
           p("From January, every serving also carries a storage-unit check on its checklist, four days before, so there is time to restock."),
           note("try", "Open Volunteer Manager, Inventory, and look at Alerts. Pick one item that says Count needed and plan who counts it.", "Try it"))],
      "quiz": {"pass": 0.75, "questions": [
        q("An item says Count needed. What can you not do yet?", ["Print its label", "Take stock out of it", "Read its code"], 1, "Nothing can be taken out of an item before its first count."),
        q("Stock of gloves runs low. Who does the Hub message?", ["The team leader", "The whole operations channel", "Nobody: it shows under Alerts"], 2, "Low and out-of-stock items show under Alerts and as a badge. No message is sent."),
        q("Who does the storage check after a serving, and where?", ["The team leader, on their own page", "The driver, in Slack", "An admin, in the Admin centre"], 0, "It is one of the team leader's forms, after the serving."),
        q("You typed a Reorder note by hand. What happens to it at the next storage check?", ["It is cleared", "It stays: a check only clears notes a check wrote", "It is emailed to the board"], 1, "A check never clears a note the team typed.")]}}))

# ---------------------------------------------------------------- 4. Thanking donors
LESSONS.append(dict(
    key="lesson:thanking-donors", title="Thanking donors: every gift, within days",
    category="Fundraising", minutes=7, xp=30,
    description="What the Hub sends by itself after a gift and what is yours to do: receipts, the personal thank-you for gifts of $250 or more, Today in the CRM, and touchpoints.",
    body={"v": 1, "summary": "What is automatic, what is personal, where the Hub tells you who to thank, and how to record that you did.",
      "chapters": [
        ch("What happens by itself", "auto",
           lead("Every gift deserves a real thank-you within a few days. The Hub does part of it; the personal part is ours."),
           ul("**A gift made online on our donation page**: the Hub emails the official receipt by itself. That one email thanks the donor and carries the receipt. A monthly donor gets one for every payment.",
              "**A gift recorded by hand** (a cheque, an e-transfer, cash): nothing is sent by itself today. Record it on the person's page in the CRM with **Record a gift**. Once its official receipt is issued, **Email it** beside the receipt sends it to the donor."),
           note("info", "When someone pays for a ticket or gets something in return, say what they received when you record the gift. The receipt then shows the right eligible amount.")),
        ch("Gifts of $250 or more", "big",
           lead("A gift of $250 or more gets a personal thank-you from a person, on top of the receipt."),
           ul("The Hub makes an urgent task, \"Thank (name) personally for their gift\", on the fundraising board, due in two days.",
              "It goes to whoever looks after individual donors (Alexis today), with a mention so it shows on their Home under what needs their attention.",
              "One task per gift. Event registrations and tickets do not make one."),
           p("A card can also appear on Home or on the donor's page: **A thank-you to send**. **Draft it** gives you words to start from; read it over and make it yours before it goes. **I've thanked them** asks how (a call, an email, a note, in person) and records it.")),
        ch("Today in the CRM", "today",
           lead("Today is the first page of the CRM: who needs someone today."),
           ul("Gifts to thank.",
              "Donors who gave last fiscal year and not yet this one.",
              "Volunteers who have been quiet for six months.",
              "New people to welcome.",
              "Follow-ups that are due."),
           p("Each line opens the person, or lets you log a touch in place: what happened, and a follow-up day if there is one.")),
        ch("Touchpoints", "touch",
           lead("A thank-you that is not recorded looks, to the next person, like a thank-you that never happened."),
           ul("Log every call, email, note or conversation on the person's page.",
              "A touch can be with an organisation as well as a person.",
              "**Sum up our touchpoints** on a contact's page gives a short summary from the records, for when you pick up a relationship someone else started."),
           note("try", "Open the CRM, Today. Pick one gift to thank, thank the donor, and log how you did it.", "Try it"))],
      "quiz": {"pass": 0.75, "questions": [
        q("Someone gives $40 on our donation page. What do they receive without anyone doing anything?", ["Nothing", "One email that thanks them and carries their official receipt", "A phone call"], 1, "Online gifts get the receipt by email by itself, and that email is the thank-you."),
        q("You record a $100 cheque by hand. What goes out by itself?", ["A receipt and a thank-you", "Nothing: the receipt goes when you press Email it", "A text message"], 1, "Nothing is automatic for gifts recorded by hand today."),
        q("A $300 gift arrives. What does the Hub do?", ["Makes an urgent task to thank the donor personally, due in two days", "Posts it in #general", "Nothing extra"], 0, "Gifts of $250 or more get a personal thank-you task on the fundraising board."),
        q("You called a donor to thank them. What is the last step?", ["Nothing, the call is enough", "Log the touch on their page", "Email the board"], 1, "Recording it is how the rest of the team knows the donor was thanked.")]}}))

# ---------------------------------------------------------------- 5. Running a fundraising event
LESSONS.append(dict(
    key="lesson:fundraising-event", title="Running a fundraising event in the Hub",
    category="Fundraising", minutes=7, xp=30,
    description="The fundraising event page, tab by tab: what it raised, its forms, its volunteers, its link pages and its tasks, and where each of those is really kept.",
    body={"v": 1, "summary": "One page per event that reads from the CRM, the Volunteer Manager, Projects and the Content Studio.",
      "chapters": [
        ch("One event, one page", "one",
           lead("Each fundraising event has one page in the Fundraising app that brings everything about it together."),
           p("Open Fundraising, then Events. The events are cards behind three filters: **On now and coming up**, **Done** and **Ideas**. A card shows what the event has raised, its forms, its volunteers and its open tasks. Click a card to open the event."),
           note("info", "The event page reads from the other apps and links out to them. Each thing still has one home.", "One home for each thing"),
           cards(("Gifts and forms", "The CRM.", "sparkle"),
                 ("Shifts and people", "The Volunteer Manager, under Fundraisers.", "people"),
                 ("Tasks", "Projects.", "flag"),
                 ("Link pages", "The Content Studio.", "shield"))),
        ch("The tabs", "tabs",
           ul("**Overview**: what needs attention, the event's details, and questions for Ask the Hub that fit your role.",
              "**Money**: tick the campaigns that count toward this event. You then see what was raised, how it came in and the latest gifts, without names.",
              "**Forms**: the event's forms with their answers at a glance. Link a form or unlink one.",
              "**Volunteers**: roles, shifts and people by stage. Link a volunteer event.",
              "**Links**: the event's link pages with 30 days of views, visitors, clicks and where people came from.",
              "**Tasks**: the open tasks of the event's project."),
           p("Board viewers see the Overview and the Money totals only.")),
        ch("The money", "money",
           lead("What an event raised is the gifts on the campaigns you ticked. If a gift is not on one of them, it is not in the total."),
           ul("A gift made on the event's own donation page carries its campaign.",
              "Record a cheque, an e-transfer or cash in the CRM with the event's campaign, and it joins the total.",
              "For a ticket, say what the person received, so the receipt is right.",
              "An older event with no gift records shows the figure that was typed for it."),
           note("warn", "Before you report a total, open Money and check the right campaigns are ticked.", "Check before you quote")),
        ch("Volunteers", "vols",
           p("In the Volunteer Manager, Fundraisers is where the fundraising team opens an event for volunteers and defines its roles, each with a link to its description. The event page's Volunteers tab shows those roles, the shifts and the people."),
           note("tip", "When you write about an event, lead with the fun and the impact, not the money. It is how we talk about every fundraiser."),
           note("try", "Open Fundraising, Events, and open one event that is coming up. On Money, check which campaigns are ticked.", "Try it"))],
      "quiz": {"pass": 0.75, "questions": [
        q("Where do an event's volunteers and shifts really live?", ["On the event page only", "In the Volunteer Manager; the event page shows them", "In a spreadsheet"], 1, "The event page reads from the Volunteer Manager and links to it."),
        q("An event's total looks too low. What do you check first?", ["That the right campaigns are ticked on Money", "The Library", "Slack"], 0, "What was raised is the gifts on the ticked campaigns."),
        q("Someone hands you $60 in cash at the event. How does it reach the event's total?", ["It cannot", "Record the gift in the CRM with the event's campaign", "Add it to the event's description"], 1, "A gift recorded with the campaign joins the total."),
        q("What does a board viewer see on an event page?", ["Everything", "The Overview and the Money totals", "Nothing"], 1, "Board viewers see the Overview and the Money totals.")]}}))

# ---------------------------------------------------------------- 6. Recruiting in the HR centre
LESSONS.append(dict(
    key="lesson:recruiting", title="Recruiting in the HR centre: from New to Hired",
    category="HR centre", minutes=8, xp=30,
    description="How an application moves through the HR centre: what each stage needs before a card can move, the tools on the card, what the Hub does by itself, and sending the onboarding.",
    body={"v": 1, "summary": "The Applications page, the stages and what each one asks for, the card, and what happens after Hired.",
      "chapters": [
        ch("The Applications page", "page",
           lead("Every application is a card in HR centre, Applications. It moves through stages, and each stage asks for what it needs first, so nobody skips a step."),
           ul("You see one stage at a time as a list. The bar on top carries the counts and says what to do at that stage.",
              "A long stage shows 15 cards, with Show all.",
              "Drag a row onto a stage in the bar to move it. **Board** shows every stage side by side."),
           h("Where applications come from"),
           ul("**job@ and the website**: filed by the Hub from the inbox.",
              "**CABM and Je Bénévole**: filed from their emails. Volunteer roles such as cooks, drivers and servers go to the Volunteer Manager instead.",
              "**A CV dropped in a position's Resumes folder** in Google Drive: a New card within about ten minutes.",
              "**Add an applicant**: for someone who applied another way. The Google Drive link to their CV is required.")),
        ch("The stages", "stages",
           stages(("New", "Just arrived. Read it and choose who handles it.", "muted"),
                  ("Reviewing", "Needs: Handled by. Call them; text \"still interested?\" if it has been a while.", "gold"),
                  ("Interview", "Needs: the position, a call logged, and the interview day and time.", "purple"),
                  ("Offer", "Needs: their email, an interview that already happened, and interview impressions.", "green"),
                  ("Hired", "Needs: the offer letter (or \"made another way\"), the day they accepted and the start date.", "green"),
                  ("Declined or Withdrawn", "Needs: a reason. A closed card can be moved back if things change.", "flag")),
           p("Skipping stages asks for everything in between. Moving a card back asks nothing. With Select, several cards move at once: the ready ones move, and the others are listed with what they need.")),
        ch("The card", "card",
           ul("**Handled by**: who looks after the applicant. They get a Slack message when the card moves to Interview, Offer or Hired.",
              "**Text: still interested?**: one text from the ops line with their own link. Yes moves the card to Reviewing, No to Withdrawn. You see the exact text before it goes.",
              "**Calls**: reached, voicemail, no answer or wrong number, with a note. At Interview you can pick the call from Quo, with its summary and transcript.",
              "**Grade**: one to five stars per interviewer, with a note.",
              "**From the CV**: what the CV says, read from the file.",
              "**Offer letter**: who they report to, hours, start date, reply-by and who signs. It is saved as a Google Doc and emailed as a PDF.",
              "**Volunteer instead**: moves someone who suits a volunteer role to the Volunteer Manager."),
           note("info", "A card that has sat in New for more than 60 days, that we texted at least once (the last text a week or more ago) and that never replied, is withdrawn by the Hub. The CV is kept. Move the card back to New to undo it.", "What the Hub does by itself")),
        ch("After Hired", "hired",
           lead("Once the offer is accepted, the new person's onboarding is one button."),
           p("Their card and their manager's Home read **Ready to send**. **Send their onboarding** opens with a first day (the offer's start date if it is still ahead, otherwise today). The manager or the HR owner presses Send, and the plan starts."),
           note("tip", "New to the board? Take the walkthrough \"Recruitment, start to finish\" in this Academy. You are the practice applicant, and Clear practice removes the practice cards afterwards."),
           note("try", "Open HR centre, Applications, and look at New. For the oldest card, choose who handles it.", "Try it"))],
      "quiz": {"pass": 0.8, "questions": [
        q("What does a card need before it can move from New to Reviewing?", ["An interview time", "Someone in Handled by", "A grade"], 1, "Reviewing needs someone handling the applicant."),
        q("Which of these does a card need to move to Offer?", ["A start date", "An interview that already happened, and interview impressions", "A signed contract"], 1, "Offer needs their email, a past interview and impressions. The start date comes at Hired."),
        q("An applicant answers No to the \"still interested?\" text. What happens to the card?", ["It stays in New", "It moves to Withdrawn", "It is deleted"], 1, "Yes moves the card to Reviewing, No to Withdrawn."),
        q("A card was withdrawn by the Hub after 60 days with no reply. What happened to the CV?", ["It was deleted", "It is kept", "It was emailed back"], 1, "The CV is kept, and moving the card back to New undoes the withdrawal."),
        q("The offer is accepted. How does the new person's onboarding start?", ["HR books a one-hour call first", "The manager or the HR owner presses Send their onboarding", "It cannot start until day 30"], 1, "The card reads Ready to send; one button sends it.")]}}))

SOURCES = {
    "lesson:program-builder": "page: WA v298, v347, v365, v369, v393 notes and the programs tour; guide count-form",
    "lesson:community-lead-serving": "c/index.html (formsList, wave350, itClEB); guides count-form and run-a-serving; wave311 notes",
    "lesson:storage-inventory": "12-12-26 Inventory status doc; page labels (Take out, Add stock, Count needed, Unit needed, Print labels); checklist wave191n; guide run-a-serving",
    "lesson:thanking-donors": "wave185 and wave392 notes; app_config big_gift_thanks, receipt_auto_online=on; crm_automations 2 = draft; page: WA v378, A thank-you to send",
    "lesson:fundraising-event": "page: WA v366 and v309 notes; 15-10-26 Gift Basket Drive page doc",
    "lesson:recruiting": "lesson 233 (How the HR centre works); page: WA v354, v218; 12-10-26 auto-withdraw doc (recruit_auto_withdraw)",
}

# where each lesson goes in the 60-day role trainings (app_config onboard_role_recommend, by_department.<dept>.first)
FIRST = {
    "progdev": ["lesson:program-builder", "lesson:community-lead-serving", 273, 248],
    "opsmtl": [262, 273, "lesson:storage-inventory", 4],
    "fundraising": [258, "lesson:thanking-donors", "lesson:fundraising-event", 229, 156],
    "hr": [233, "lesson:recruiting", 113, 114],
}

ALLOWED = {"lead", "p", "h", "list", "steps", "cards", "stages", "callout"}

def check():
    keys = set()
    for L in LESSONS:
        assert L["key"] not in keys; keys.add(L["key"])
        assert L["key"] in SOURCES
        b = L["body"]; ids = set()
        for c in b["chapters"]:
            assert c["t"] and c["id"] not in ids; ids.add(c["id"])
            for k in c["blocks"]:
                assert k["type"] in ALLOWED, k
                if k["type"] in ("list",): assert k["items"] and all(isinstance(x, str) for x in k["items"])
                if k["type"] in ("steps", "cards", "stages"): assert all(x["t"] and x["d"] for x in k["items"])
                if k["type"] == "callout": assert k["tone"] in ("info", "tip", "warn", "try") and k["text"]
                if k["type"] in ("lead", "p", "h"): assert k["text"]
        for x in b["quiz"]["questions"]:
            assert 0 <= x["c"] < len(x["a"]) and x["why"]
        txt = json.dumps(L, ensure_ascii=False)
        for bad in ("\u2014", "\u2013", " AI ", "AI-", "$j$", "$w$"):
            assert bad not in txt, (L["key"], bad)
    for d, lst in FIRST.items():
        for x in lst: assert isinstance(x, int) or x in keys

def sql():
    rows = json.dumps([dict(key=L["key"], title=L["title"], description=L["description"], category=L["category"],
                            minutes=L["minutes"], xp=L["xp"], body=L["body"]) for L in LESSONS], ensure_ascii=False)
    first = json.dumps(FIRST)
    return """-- wave463 (27/12/26): six role lessons in the Avenue Academy, and their place in the 60-day role trainings. Data only.
-- Undo: update public.trainings set active = false where key in (%(keys)s);
--       and put app_config onboard_role_recommend back from the change_log row (entity_id 'onboard_role_recommend', field 'wave463').
do $w$
declare r record; v_id bigint; ids jsonb := '{}'::jsonb; cfg jsonb; old text; d text; lst jsonb; nw jsonb; x jsonb;
begin
  for r in select * from jsonb_to_recordset($j$%(rows)s$j$::jsonb)
           as t(key text, title text, description text, category text, minutes int, xp int, body jsonb) loop
    if exists (select 1 from public.trainings where key = r.key) then raise exception 'the lesson % is already there', r.key; end if;
    insert into public.trainings (category, title, description, source, path_group, sort, active, kind, key, body, minutes, xp)
    values (r.category, r.title, r.description, 'hub', null, 0, true, 'lesson', r.key, r.body, r.minutes, r.xp) returning id into v_id;
    ids := ids || jsonb_build_object(r.key, v_id);
  end loop;
  select value into old from public.app_config where key = 'onboard_role_recommend';
  cfg := old::jsonb;
  for d, lst in select * from jsonb_each($j$%(first)s$j$::jsonb) loop
    if cfg #> array['by_department', d] is null then raise exception 'no department % in the role trainings', d; end if;
    nw := '[]'::jsonb;
    for x in select * from jsonb_array_elements(lst) loop
      if jsonb_typeof(x) = 'string' then nw := nw || to_jsonb((ids ->> (x #>> '{}'))::bigint); else nw := nw || x; end if;
    end loop;
    cfg := jsonb_set(cfg, array['by_department', d, 'first'], nw);
  end loop;
  update public.app_config set value = cfg::text, updated_at = now() where key = 'onboard_role_recommend';
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('app_config', 'onboard_role_recommend', 'wave463', old, cfg::text, 'Claude (Steel, 27/12/26)'),
         ('release', 'wave463', 'trainings', null, 'six role lessons added: ' || ids::text, 'Claude (Steel, 27/12/26)');
end $w$;
select id, key, title, minutes from public.trainings where key in (%(keys)s) order by id;
""".replace("%(rows)s", rows).replace("%(first)s", first).replace("%(keys)s", ", ".join("'%s'" % L["key"] for L in LESSONS))

if __name__ == "__main__":
    check()
    sys.stdout.write(sql())
