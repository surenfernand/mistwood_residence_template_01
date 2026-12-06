from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from pathlib import Path

ROOT = Path(r"F:\mistwood\mistwood_residence_template_01")
OUT = ROOT / "Mistwood_Residence_Admin_Panel_Client_Guide.docx"
LOGIN = ROOT / "client-guide-assets" / "01-admin-login-annotated.png"

GREEN = "0C452E"
GOLD = "D1A93A"
PALE = "F3F0E8"
GRAY = "D9D9D9"

NAV_PATHS = {
    'Dashboard': 'Dashboard',
    'Notifications': 'Notifications',
    'My profile': 'Account > Account',
    'Account settings': 'Account > Account settings',
    'Appearance': 'Account > Account settings > Appearance',
    'Booking Requests': 'Bookings > Booking Requests',
    'Create booking': 'Bookings > Create booking',
    'Today’s movements and QR check-in': 'Bookings > Today’s movements / QR check-in',
    'Availability & Calendar': 'Availability & Calendar',
    'Offers': 'Offers',
    'Payments': 'Payments',
    'Guests & Enquiries': 'Guests & Enquiries',
    'Guest reviews': 'Guest reviews',
    'Users & Permissions': 'Users & Permissions',
    'General': 'Settings > General',
    'Booking': 'Settings > Booking',
    'Integrations': 'Settings > Integrations',
    'Apartment Gallery': 'Settings > Apartment Gallery',
}

def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd'); shd.set(qn('w:fill'), fill); tcPr.append(shd)

def set_cell_text(cell, text, bold=False, color=None):
    cell.text = ""
    p = cell.paragraphs[0]
    r = p.add_run(text); r.bold = bold
    if color: r.font.color.rgb = RGBColor.from_string(color)
    p.paragraph_format.space_after = Pt(0)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_bullets(doc, items):
    for item in items:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(item)

def add_steps(doc, steps):
    for step in steps:
        p = doc.add_paragraph(style='List Number')
        p.add_run(step)

def add_note(doc, label, text):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.columns[0].width = Inches(1.15)
    table.columns[1].width = Inches(5.9)
    shade(table.cell(0,0), GREEN); shade(table.cell(0,1), PALE)
    set_cell_text(table.cell(0,0), label.upper(), True, "FFFFFF")
    set_cell_text(table.cell(0,1), text)
    doc.add_paragraph().paragraph_format.space_after = Pt(1)

def add_flowchart(doc, title, steps):
    """A simple, print-friendly vertical flowchart with large click-path boxes."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    r = p.add_run(title.upper())
    r.bold = True; r.font.size = Pt(10); r.font.color.rgb = RGBColor.from_string(GREEN)
    for index, step in enumerate(steps):
        box = doc.add_table(rows=1, cols=1)
        box.alignment = WD_TABLE_ALIGNMENT.CENTER
        box.autofit = False
        cell = box.cell(0, 0)
        shade(cell, PALE if index % 2 == 0 else "E4EEE8")
        set_cell_text(cell, step, True, GREEN)
        cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        if index < len(steps) - 1:
            arrow = doc.add_paragraph('↓')
            arrow.alignment = WD_ALIGN_PARAGRAPH.CENTER
            arrow.paragraph_format.space_before = Pt(0)
            arrow.paragraph_format.space_after = Pt(0)
            arrow.runs[0].font.size = Pt(15)
            arrow.runs[0].font.color.rgb = RGBColor.from_string(GOLD)

def heading(doc, title, level=1):
    p = doc.add_heading(title, level=level)
    p.paragraph_format.keep_with_next = True
    if title in NAV_PATHS:
        nav = doc.add_paragraph()
        nav.paragraph_format.space_after = Pt(4)
        label = nav.add_run('Go to: ')
        label.bold = True
        path = nav.add_run(NAV_PATHS[title])
        path.font.color.rgb = RGBColor.from_string(GREEN)
        path.font.italic = True
    return p

def add_page_number(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.add_run("Mistwood Residence Admin Guide  |  ")
    fld = OxmlElement('w:fldSimple'); fld.set(qn('w:instr'), 'PAGE')
    p._p.append(fld)

doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(.7); sec.bottom_margin = Inches(.65)
sec.left_margin = Inches(.75); sec.right_margin = Inches(.75)
add_page_number(sec)

styles = doc.styles
styles['Normal'].font.name = 'Aptos'; styles['Normal']._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos')
styles['Normal'].font.size = Pt(10.5)
styles['Normal'].paragraph_format.space_after = Pt(6)
for name, size in [('Title', 26), ('Heading 1', 17), ('Heading 2', 13), ('Heading 3', 11)]:
    s = styles[name]; s.font.name = 'Aptos Display'; s._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos Display')
    s.font.size = Pt(size); s.font.color.rgb = RGBColor.from_string(GREEN)
    s.font.bold = True
styles['Heading 1'].paragraph_format.space_before = Pt(14); styles['Heading 1'].paragraph_format.space_after = Pt(6)
styles['Heading 2'].paragraph_format.space_before = Pt(9); styles['Heading 2'].paragraph_format.space_after = Pt(4)

# Cover
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.space_before = Pt(95)
r = p.add_run('MISTWOOD RESIDENCE'); r.bold = True; r.font.size = Pt(15); r.font.color.rgb = RGBColor.from_string(GOLD)
p = doc.add_paragraph(style='Title'); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.add_run('Admin Panel\nClient Guide')
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('A practical reference for managing bookings, availability, offers, guest communications and website content.'); r.font.size = Pt(12)
doc.add_paragraph('')
table = doc.add_table(rows=3, cols=2); table.alignment = WD_TABLE_ALIGNMENT.CENTER
for i, (a,b) in enumerate([('Prepared for', 'Mistwood Residence client'), ('Purpose', 'Everyday administration and safe content updates'), ('Updated', '05 December 2026')]):
    shade(table.cell(i,0), GREEN); shade(table.cell(i,1), PALE)
    set_cell_text(table.cell(i,0), a, True, 'FFFFFF'); set_cell_text(table.cell(i,1), b)
doc.add_page_break()

heading(doc, 'Start here')
doc.add_paragraph('Use this guide whenever you need to make a change in the Mistwood Residence admin panel. The menu you can see depends on your role, so a team member may not have access to every item described below.')
heading(doc, 'Sign in securely', 2)
doc.add_picture(str(LOGIN), width=Inches(6.85))
p = doc.add_paragraph('Figure 1. Numbered click guide: 1 enter your email, 2 enter your password, 3 select Login, 4 select Forgot Password? if you cannot sign in.')
p.style = 'Caption'
add_steps(doc, ['Open the admin address supplied for your website, then enter your email address and password.', 'Choose Remember Me only on a private, trusted device.', 'Select Login. If you cannot sign in, select Forgot Password? and request a reset link using your admin email.', 'Create a new password using at least 8 characters, one uppercase letter, one lowercase letter and one number.'])
add_note(doc, 'Security', 'If a staff member leaves, deactivate their account in Users & Permissions rather than sharing a common password.')

heading(doc, 'Your navigation map')
doc.add_paragraph('The left-hand menu is the quickest way to move around the panel. The table below explains the purpose of each menu item.')
rows = [
('Dashboard', 'Today’s overview, alerts, recent requests and quick links.'), ('Notifications', 'Read and clear booking, payment and enquiry alerts.'), ('Account', 'Your name, password and device-only display preferences.'), ('Bookings', 'Requests, manual bookings, today’s arrivals/departures and QR check-in.'), ('Availability & Calendar', 'View dates, create stays and block dates for maintenance or owner use.'), ('Offers', 'Create or change discounts shown on the public Offers page.'), ('Payments', 'Review received, pending and refunded booking payments.'), ('Guests & Enquiries', 'Read website enquiries and view previous guest details.'), ('Guest reviews', 'Publish, hide or delete guest review submissions.'), ('Users & Permissions', 'Invite colleagues, set roles and deactivate access.'), ('Settings', 'Property details, booking rules, notifications, integrations and gallery media.')]
t = doc.add_table(rows=1, cols=2); t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER
for i, label in enumerate(['Menu item', 'Use it for']): shade(t.cell(0,i), GREEN); set_cell_text(t.cell(0,i), label, True, 'FFFFFF')
for a,b in rows:
    cells = t.add_row().cells; set_cell_text(cells[0], a, True); set_cell_text(cells[1], b)

heading(doc, 'Daily operating workflow')
add_steps(doc, ['Open Dashboard and check new booking requests, unanswered enquiries, arrivals and departures.', 'Open Booking Requests. Review each new request and open it before confirming or declining it.', 'Use Today’s movements to check in arrivals and check out departures.', 'Review Notifications and Guests & Enquiries before the end of the day.', 'Use Availability & Calendar to confirm dates are accurate before creating an offer or taking a manual booking.'])
add_flowchart(doc, 'Daily admin check', ['Dashboard', 'Bookings > Booking Requests', 'Bookings > Today’s movements', 'Notifications', 'Guests & Enquiries'])
doc.add_page_break()

heading(doc, 'Dashboard and notifications')
heading(doc, 'Dashboard', 2)
doc.add_paragraph('Dashboard is the daily overview. It shows counts for new booking requests, unanswered enquiries, arrivals, departures, confirmed bookings and estimated monthly revenue. It also includes a calendar, quick actions, alerts, recent booking requests and upcoming stays.')
add_bullets(doc, ['Select View All Requests to open the booking queue.', 'Use the calendar as a quick date check; open Availability & Calendar for edits.', 'Treat alerts as prompts to review the linked booking, payment or enquiry before acting.'])
heading(doc, 'Notifications', 2)
add_steps(doc, ['Select Notifications in the menu.', 'Select an unread item to open the related record; it is marked read when opened.', 'Use Mark all as read only after checking the relevant records.', 'Use Load more if older alerts are available.'])

heading(doc, 'Account')
heading(doc, 'My profile', 2)
add_steps(doc, ['Open Account, then Account.', 'Change only your Display name; email address and role are controlled by the administrator.', 'Select Save changes and wait for the confirmation message.'])
heading(doc, 'Account settings', 2)
add_steps(doc, ['Open Account, then Account settings.', 'Enter your current password, a new password and confirmation.', 'Check that all password rules are satisfied, then select Update password.'])
heading(doc, 'Appearance', 2)
doc.add_paragraph('Appearance lets you choose a compact sidebar or reduce animation. These choices are saved in this browser only and do not change another team member’s view.')

heading(doc, 'Bookings')
heading(doc, 'Booking Requests', 2)
doc.add_paragraph('This is the main booking queue. Use the status chips and search fields to find a request, then use the view button to open all guest, stay, payment and status-history details.')
add_steps(doc, ['Open the request and verify the guest name, dates, number of guests and contact details.', 'Confirm only after checking availability and payment status. Use Decline when the stay cannot be accepted.', 'Use Export CSV when you need an offline copy of the filtered request list.', 'Use Cancel and refund only when you intend to cancel the stay and return the displayed amount to the guest. Read the refund preview before confirming.'])
add_note(doc, 'Important', 'Confirming a booking changes the reservation status. Cancel and refund is a financial action and cannot be undone from the panel.')
add_flowchart(doc, 'Process a booking request', ['Bookings > Booking Requests', 'Open the request', 'Check dates, guest details and payment', 'Confirm or Decline', 'For a cancellation: Cancel and refund > Confirm'])
heading(doc, 'Create booking', 2)
add_steps(doc, ['Open Bookings, then Create booking.', 'Enter arrival and departure dates, guest count and required guest contact details.', 'Review the dates against Availability & Calendar.', 'Select Create confirmed stay. This reserves the dates immediately.'])
heading(doc, 'Today’s movements and QR check-in', 2)
doc.add_paragraph('Today’s movements separates arrivals and departures. Use Check in only for confirmed arrivals, and Check out only for guests already checked in. QR check-in accepts a valid booking link or uses the camera scanner; always confirm the displayed guest and dates before completing the action.')

heading(doc, 'Availability & Calendar')
add_steps(doc, ['Open Availability & Calendar and move between months with the arrow buttons.', 'Choose Month or List view as needed; select Today to return to the current date.', 'Select a free date and choose Add booking for a guest reservation.', 'Choose Block dates for maintenance, owner use or another non-guest reason. Enter the start date, end date and a clear reason, then select Save block.', 'Select an existing block to remove it only when the dates should become available again.'])
add_note(doc, 'Tip', 'Use a booking for a guest stay. Use a date block only when no guest reservation should exist for the period.')
add_flowchart(doc, 'Reserve or block dates', ['Availability & Calendar', 'Choose the required date or date range', 'Add booking for a guest stay OR Block dates for owner/maintenance use', 'Enter details and select Save', 'Check the calendar before leaving the page'])
doc.add_page_break()

heading(doc, 'Offers, payments and guests')
heading(doc, 'Offers', 2)
add_steps(doc, ['Open Offers and select Add Offer, or select Edit beside an existing offer.', 'Complete the name, public description, discount percentage, minimum nights and valid start/end dates.', 'Choose an offer image and write useful image description text.', 'Set an optional badge or featured status. Keep Active selected only when the promotion should appear on the website and affect booking quotes.', 'Select Save offer. Check the public Offers page after saving.'])
add_note(doc, 'Important', 'Deleting an offer removes it from the website. Deactivating is safer when you may want to reuse it later.')
add_flowchart(doc, 'Create an offer', ['Offers', 'Add Offer', 'Enter name, dates, discount and minimum nights', 'Set Active and optional Featured', 'Save offer > check the public Offers page'])
heading(doc, 'Payments', 2)
doc.add_paragraph('Payments is a read-only ledger for booking payment, deposit and refund records. Use its tabs, search and filters to locate a booking, transaction reference or status. Review the booking request before resolving a payment question; refunds are initiated from the booking, not from this list.')
heading(doc, 'Guests & Enquiries', 2)
doc.add_paragraph('The Enquiries table contains messages submitted from the website. Use the email and telephone details to respond through your normal business channel, then update the booking process as required. The Guest Directory provides prior stay dates and contact details. Search within either panel to find a guest quickly.')

heading(doc, 'Guest reviews')
add_steps(doc, ['Open Guest reviews and inspect the rating, guest name, stay details and review text.', 'Select Publish to make an approved review available on the website.', 'Select Hide to remove a published review without deleting the record.', 'Select Delete only for content that should be permanently removed.'])
add_note(doc, 'Important', 'Delete is permanent. Use Hide when a review may need to be restored later.')
add_flowchart(doc, 'Review a guest review', ['Guest reviews', 'Read the rating and review text', 'Publish for public display OR Hide to remove from display', 'Delete only when permanent removal is intended'])

heading(doc, 'Users & Permissions')
add_steps(doc, ['Open Users & Permissions and select Add team member.', 'Enter the colleague’s name and email, choose the role that matches their responsibilities, then send the invitation.', 'The colleague receives a secure setup link to create their own password.', 'Use Resend invite if the setup link expires or was not received.', 'Select Edit to change the role or deactivate access. Deactivate a user as soon as they no longer need access.'])
doc.add_paragraph('The panel supports a maximum of five active users. Give each person the lowest access level needed for their job.')
add_flowchart(doc, 'Add a team member', ['Users & Permissions', 'Add team member', 'Enter name and email > choose role', 'Send invitation', 'Use Edit to change role or deactivate access'])

heading(doc, 'Settings')
doc.add_paragraph('Settings changes the public website and booking behaviour. Select the relevant tab, make changes, then use the Save changes bar at the bottom. Integrations and Apartment Gallery save through their own controls.')
heading(doc, 'General', 2)
doc.add_paragraph('Update property name, tagline, description, public email, phone, WhatsApp number and address. Check time zone, date format and currency carefully; these affect customer-facing information.')
heading(doc, 'Booking', 2)
doc.add_paragraph('Set nightly rate, minimum/maximum stay, maximum guests, advance-booking period, same-day rules, check-in/out times, deposit requirement and cancellation policy. Check the booking journey after a material rate or rule change.')
heading(doc, 'Notifications', 2)
doc.add_paragraph('Set the admin alert address, reply-to address and sender name. Choose which guest confirmations, receipts, reminders and administrator alerts are sent, and choose the in-app notification and digest behaviour.')
heading(doc, 'Integrations', 2)
doc.add_paragraph('Use this tab to review connected services and integration activity. Do not change payment or email credentials unless you have the required provider details and have tested the change safely.')
heading(doc, 'Apartment Gallery', 2)
add_steps(doc, ['Use Upload photo to add a new image. Supply a meaningful alt-text description, category and display order; tick Published only when ready for the public apartment page.', 'Use Edit on an existing photo to correct its description, category, order or published state.', 'Use Upload video for MP4/WebM files. Include a poster image or public poster path, title, alt text, duration and display order.', 'Use Remove/Delete only after confirming the selected asset; uploaded items can be removed from the server.'])
add_note(doc, 'Publish check', 'After any Settings or gallery update, open the public website in a private browser window to confirm the intended result.')

heading(doc, 'Quick troubleshooting')
rows = [('Cannot sign in', 'Use Forgot Password? with the email address assigned to your account. Ask an administrator to check your user is active.'), ('A menu item is missing', 'Your assigned role may not include that permission. Ask the administrator, not another staff member, to review it.'), ('Changes are not visible publicly', 'Confirm you selected Save changes or the item is marked Active/Published. Refresh the public site after a short wait.'), ('Booking dates look wrong', 'Open Availability & Calendar; check for a manual booking or date block before changing a reservation.'), ('Need to correct a financial issue', 'Open the linked booking and review the payment status. Do not repeat a cancellation/refund action if a status already changed.')]
t = doc.add_table(rows=1, cols=2); t.style = 'Table Grid'
for i, label in enumerate(['Situation', 'What to do']): shade(t.cell(0,i), GREEN); set_cell_text(t.cell(0,i), label, True, 'FFFFFF')
for a,b in rows:
    cells=t.add_row().cells; set_cell_text(cells[0],a,True); set_cell_text(cells[1],b)

doc.save(OUT)
print(OUT)
