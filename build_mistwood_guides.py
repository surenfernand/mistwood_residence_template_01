from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(r"F:\mistwood\mistwood_residence_template_01")
SHOTS = ROOT / "client-guide-assets" / "sanitized"
GREEN, GOLD, PALE, INK, LINE = "0C452E", "D1A93A", "F3F0E8", "20312A", "D9D9D9"

def shade(cell, colour):
    tc = cell._tc.get_or_add_tcPr(); shd = OxmlElement("w:shd"); shd.set(qn("w:fill"), colour); tc.append(shd)

def cell(cell, text, bold=False, colour=None):
    cell.text = ""; p = cell.paragraphs[0]; p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text); r.bold = bold
    if colour: r.font.color.rgb = RGBColor.from_string(colour)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

def footer(section, label):
    p = section.footer.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.add_run(label + "  |  ")
    tab = OxmlElement("w:ptab")
    for a,v in (("alignment","right"),("relativeTo","margin"),("leader","none")): tab.set(qn("w:"+a),v)
    p.add_run()._r.append(tab)
    f = OxmlElement("w:fldSimple"); f.set(qn("w:instr"), "PAGE"); p._p.append(f)

def set_styles(doc):
    sec=doc.sections[0]; sec.top_margin=Inches(.72); sec.bottom_margin=Inches(.65); sec.left_margin=Inches(.78); sec.right_margin=Inches(.78)
    footer(sec, "Mistwood Residence")
    normal=doc.styles['Normal']; normal.font.name='Aptos'; normal._element.rPr.rFonts.set(qn('w:eastAsia'),'Aptos'); normal.font.size=Pt(10.3); normal.font.color.rgb=RGBColor.from_string(INK); normal.paragraph_format.space_after=Pt(6); normal.paragraph_format.line_spacing=1.08
    for n,size in [('Title',27),('Heading 1',18),('Heading 2',13),('Heading 3',11)]:
        s=doc.styles[n]; s.font.name='Aptos Display'; s._element.rPr.rFonts.set(qn('w:eastAsia'),'Aptos Display'); s.font.size=Pt(size); s.font.bold=True; s.font.color.rgb=RGBColor.from_string(GREEN)
    doc.styles['Heading 1'].paragraph_format.space_before=Pt(14); doc.styles['Heading 1'].paragraph_format.space_after=Pt(6); doc.styles['Heading 1'].paragraph_format.page_break_before=True
    doc.styles['Heading 2'].paragraph_format.space_before=Pt(9); doc.styles['Heading 2'].paragraph_format.space_after=Pt(4)
    doc.styles['Caption'].font.name='Aptos'; doc.styles['Caption'].font.size=Pt(8.5); doc.styles['Caption'].font.italic=True
    for style in ['List Bullet','List Number']:
        doc.styles[style].font.name='Aptos'; doc.styles[style].font.size=Pt(10.3)

def heading(d, text, level=1):
    p=d.add_heading(text,level); p.paragraph_format.keep_with_next=True; return p

def note(d,label,text,warning=False):
    t=d.add_table(rows=1,cols=2); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.autofit=False
    t.columns[0].width=Inches(1.05); t.columns[1].width=Inches(5.95)
    shade(t.cell(0,0), GOLD if warning else GREEN); shade(t.cell(0,1), PALE)
    cell(t.cell(0,0),label.upper(),True,"FFFFFF"); cell(t.cell(0,1),text)
    d.add_paragraph().paragraph_format.space_after=Pt(1)

def screenshot(d, name, caption):
    d.add_picture(str(SHOTS / (name + '.jpg')), width=Inches(5.35))
    p=d.add_paragraph('Screenshot: ' + caption); p.style='Caption'

def steps(d, items):
    for item in items: d.add_paragraph(item,style='List Number')

def bullets(d, items):
    for item in items: d.add_paragraph(item,style='List Bullet')

def table(d, headers, rows, widths=None):
    t=d.add_table(rows=1,cols=len(headers)); t.style='Table Grid'; t.alignment=WD_TABLE_ALIGNMENT.CENTER
    for i,h in enumerate(headers): shade(t.cell(0,i),GREEN); cell(t.cell(0,i),h,True,'FFFFFF')
    for ri,row in enumerate(rows):
        cs=t.add_row().cells
        for i,v in enumerate(row):
            if ri%2: shade(cs[i],"F7F7F4")
            cell(cs[i],v,i==0)
    return t

def cover(d,title,subtitle,audience):
    p=d.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.space_before=Pt(110)
    r=p.add_run('MISTWOOD RESIDENCE'); r.bold=True; r.font.size=Pt(15); r.font.color.rgb=RGBColor.from_string(GOLD)
    p=d.add_paragraph(style='Title'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.add_run(title)
    p=d.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.add_run(subtitle).font.size=Pt(12)
    d.add_paragraph('')
    table(d,['Prepared for','Audience','Updated'],[['Mistwood Residence','%s'%audience,'6 December 2026']])
    # Each main heading starts a clean page, so no additional manual break is needed here.

def toc(d, entries):
    heading(d,'Contents'); d.add_paragraph('Use the headings to find the task you need. Page numbers update when this document is opened in Word.')
    for entry in entries:
        p=d.add_paragraph(); p.paragraph_format.space_after=Pt(3)
        r=p.add_run(entry); r.font.color.rgb=RGBColor.from_string(GREEN)
    d.add_page_break()

def howto(d):
    heading(d,'How to use this guide')
    d.add_paragraph('This guide starts after you have signed in to the Mistwood Residence admin panel. Use the left-hand menu to open the area named in each section. Follow the numbered steps in order and read every warning before you save, confirm, cancel or delete anything.')
    note(d,'Good practice','Check the final page on the public website after a change that affects guests. If a menu item is missing, ask the administrator to check your permissions.')

def quick():
    d=Document(); set_styles(d); cover(d,'Client Admin Quick Guide','Everyday booking and guest-service tasks','Property owner and everyday staff')
    toc(d,['How to use this guide','Welcome and daily routine','Dashboard','Booking Requests','Create a Manual Booking','Today’s Arrivals and Departures','QR Check-in','Availability & Calendar','Notifications and Guest Enquiries','Offers','Payments','Guest Reviews','Quick troubleshooting'])
    howto(d)
    heading(d,'Welcome and daily routine')
    d.add_paragraph('Use this short guide for the routine work that keeps bookings, guest stays and enquiries up to date.')
    table(d,['Daily check','What to do'],[('New requests','Open Booking Requests and review every new request.'),('Today’s stays','Check arrivals and departures before the guest arrives or leaves.'),('Alerts and enquiries','Open Notifications and Guests & Enquiries; follow up on anything needing action.'),('Availability','Check the calendar before accepting a booking, adding a stay or creating an offer.')])
    heading(d,'Dashboard')
    screenshot(d,'dashboard','Dashboard overview. Guest details are hidden.')
    d.add_paragraph('Open Dashboard for the day’s overview. It shows new booking requests, arrivals, departures, alerts, recent requests and quick actions. Use it to decide what needs attention first.')
    bullets(d,['Select View All Requests to open the booking queue.','Use Quick Actions when you need to create a booking, block dates or add an offer.','Open an alert before marking it as read.'])
    heading(d,'Booking Requests')
    screenshot(d,'booking-requests','Booking Requests page. Guest information is hidden.')
    d.add_paragraph('Go to Bookings > Booking Requests.')
    steps(d,['Open a new request.','Check guest details, stay dates, number of guests, calendar availability and payment status.','Select Confirm only when the booking can be accepted.','Select Decline when the stay cannot be accepted.'])
    note(d,'Warning','Confirm changes the booking status. Use cancellation or refund actions carefully and only from the related booking record.',True)
    heading(d,'Create a Manual Booking')
    screenshot(d,'manual-booking','Create booking form.')
    d.add_paragraph('Go to Bookings > Create booking.')
    steps(d,['Add arrival and departure dates, guest count and guest contact details.','Check the dates in Availability & Calendar.','Create the confirmed stay.'])
    note(d,'Important','Creating a confirmed stay reserves the dates immediately.',True)
    heading(d,'Today’s Arrivals and Departures')
    screenshot(d,'todays-movements','Today’s movements page.')
    d.add_paragraph('Go to Bookings > Today’s movements. The page separates today’s arrivals and departures.')
    steps(d,['Open the relevant booking.','Verify the guest and booking details.','Select Check in for a confirmed arrival, or Check out for a guest who has left.'])
    note(d,'Tip','Always verify the guest and booking details before updating a stay status.')
    heading(d,'QR Check-in')
    screenshot(d,'qr-checkin','QR check-in page.')
    d.add_paragraph('Go to Bookings > QR check-in. Scan the guest’s QR code or enter the booking link when the camera cannot be used.')
    steps(d,['Scan the code or enter the booking link.','Review the displayed guest, stay dates and booking status.','Confirm the check-in only when they match the guest in front of you.'])
    heading(d,'Availability & Calendar')
    screenshot(d,'availability','Availability & Calendar.')
    d.add_paragraph('Use Availability & Calendar before making a commitment on dates.')
    steps(d,['Move to the required month and choose Month or List view.','Select a free date to add a guest booking.','Use Block dates for maintenance or owner use; enter the reason and date range.','Review the calendar before you leave the page.'])
    note(d,'Tip','Use a booking for a guest stay. Use a date block only when no guest reservation should exist.')
    heading(d,'Notifications and Guest Enquiries')
    screenshot(d,'guests-enquiries','Guests & Enquiries. Contact details are hidden.')
    d.add_paragraph('Notifications highlight booking, payment, enquiry and stay activity. Guests & Enquiries lists messages from the website and previous guest details.')
    steps(d,['Open the alert or enquiry.','Check the linked booking or message.','Respond through the approved business channel if needed.','Mark a notification as read only after the related item has been checked.'])
    heading(d,'Offers')
    screenshot(d,'offers','Offers list and Add Offer action.')
    d.add_paragraph('Go to Offers to add or change a promotion.')
    steps(d,['Enter the offer name, discount, valid dates and minimum nights.','Set Active when the offer should be visible and usable on the website.','Save, then check the public Offers page.'])
    table(d,['Status','Meaning'],[('Active','Visible and usable on the website.'),('Inactive','Saved but not shown to guests.'),('Delete','Permanently removes the offer.')])
    heading(d,'Payments')
    screenshot(d,'payments','Payments overview. Financial details are hidden.')
    d.add_paragraph('Payments is mainly for checking payment, deposit and refund status. Search for the booking or transaction, then open the linked booking before taking action.')
    note(d,'Warning','Start a refund from the related booking record, not casually from the payments list.',True)
    heading(d,'Guest Reviews')
    screenshot(d,'reviews','Guest reviews. Guest details are hidden.')
    d.add_paragraph('Go to Guest reviews and read the review before changing its visibility.')
    table(d,['Action','Result'],[('Publish','Shows the review on the website.'),('Hide','Removes it from the website but keeps the record.'),('Delete','Permanently removes the review.')])
    heading(d,'Quick troubleshooting')
    table(d,['Problem','What to do'],[('Cannot find a menu item','Ask the administrator to check permissions.'),('Website change is not visible','Confirm Save and Active/Published, then refresh the public page.'),('Dates look wrong','Check Availability & Calendar for bookings or blocks.'),('Payment issue','Open the linked booking and check its status before taking action.')])
    return d

def ops():
    d=Document(); set_styles(d); cover(d,'Admin Operations and Settings Guide','Management settings, public website controls and team access','Owner and admin users')
    toc(d,['How to use this guide','Guide purpose and safe administration','Users and Permissions','Property General Settings','Booking Settings','Notification Settings','Offers and Pricing Control','Gallery and Website Content','Integrations','Final public website check','Admin troubleshooting'])
    howto(d)
    heading(d,'Guide purpose and safe administration')
    d.add_paragraph('Use this guide for changes that can affect the public website, bookings, rates or staff access. Make one clear change at a time, save it, then check the public result.')
    note(d,'Check before saving','Confirm the correct property details, dates, amounts, status and person are selected. Do not change payment or email credentials without the owner’s provider details and a safe test plan.',True)
    heading(d,'Users and Permissions')
    screenshot(d,'users','Users & Permissions. Team details are hidden.')
    d.add_paragraph('Go to Users & Permissions. Give each team member their own account and the lowest access level that supports their work.')
    steps(d,['Select Add team member.','Enter the person’s name and email address.','Choose the correct role.','Send the invitation.','Use Edit to change a role or deactivate a member who no longer needs access.'])
    note(d,'Warning','Never share a common password. Deactivate access promptly when a staff member leaves.',True)
    heading(d,'Property General Settings')
    screenshot(d,'settings-general','General Settings. Contact information is hidden.')
    d.add_paragraph('Go to Settings > General. Review the property name, public email, phone, WhatsApp number, address, time zone, date format and currency.')
    note(d,'Public details','These details can appear on the public website. Check spelling and country codes before saving.')
    heading(d,'Booking Settings')
    screenshot(d,'settings-booking','Booking settings.')
    d.add_paragraph('Go to Settings > Booking. This area controls the rules guests see during booking.')
    bullets(d,['Nightly rate and minimum/maximum stay','Maximum guests and advance booking period','Same-day booking rules','Check-in and check-out times','Deposit requirement and cancellation policy'])
    note(d,'Warning','After changing rates or rules, check the public booking journey before relying on the change.',True)
    heading(d,'Notification Settings')
    screenshot(d,'settings-notifications','Notification settings. Email fields are hidden.')
    d.add_paragraph('Go to Settings > Notifications. Set the admin alert address, reply-to address and sender name. Choose the settings for guest confirmations, receipts, reminders and admin alerts.')
    bullets(d,['Use a monitored business email for admin alerts.','Check reply-to information carefully; guests may use it to contact the property.','Review reminders and receipts after changing the sender or message settings.'])
    heading(d,'Offers and Pricing Control')
    screenshot(d,'offers','Offers and pricing controls.')
    d.add_paragraph('Use Offers to change promotions. Update only the offer you intend to change, then save and test it on the public site.')
    table(d,['Before publishing an offer','Check'],[('Dates','Start and end dates are correct and still relevant.'),('Discount','The percentage or amount is intentional.'),('Stay rule','Minimum nights match the offer.'),('Status','Active is selected only when it should be live.')])
    heading(d,'Gallery and Website Content')
    screenshot(d,'settings-gallery','Apartment Gallery settings.')
    d.add_paragraph('Go to Settings > Apartment Gallery. This area controls photos and videos shown on the public apartment pages.')
    steps(d,['Upload the correct photo.','Add meaningful alt text for guests using screen readers.','Select the right category and display order.','Publish when the item is ready, or unpublish to keep it off the website.','Use Edit to update an existing item.','For video, add a clear title, poster image and display order.'])
    note(d,'Warning','Confirm the file is the correct one before removing any image or video.',True)
    heading(d,'Integrations')
    screenshot(d,'settings-integrations','Integrations settings.')
    d.add_paragraph('Go to Settings > Integrations to view connected services and activity.')
    note(d,'Important','Do not change payment or email credentials unless the owner has the correct provider details and a safe test plan.')
    heading(d,'Final public website check')
    d.add_paragraph('Complete this check after any change that affects guests, booking rules, rates, offers or public content.')
    steps(d,['Save the change.','Confirm the item is Active or Published.','Open the public website in a private or incognito browser window.','Check the exact page affected.','Test a sample booking flow after a material rate or rule change.'])
    heading(d,'Admin troubleshooting')
    table(d,['Problem','What to do'],[('Missing permissions','Ask an Owner to check the user’s assigned role.'),('Incorrect public details','Correct them in Settings > General, save, then recheck the public page.'),('Offer not visible','Check valid dates, minimum nights and Active status.'),('Gallery media not visible','Check Published status, category and display order.'),('Calendar conflict','Check for existing bookings or date blocks before editing.'),('Suspected payment/refund issue','Open the linked booking and review its status; do not repeat an action already recorded.')])
    return d

for document, name in ((quick(),'Mistwood_Residence_Client_Admin_Quick_Guide.docx'),(ops(),'Mistwood_Residence_Admin_Operations_Guide.docx')):
    document.save(ROOT/name)
    print(ROOT/name)
