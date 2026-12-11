"""Generate an editable, designed overview and AWS architecture deck for Myapp."""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


OUT = Path(__file__).with_name("myapp_architecture.pptx")

NAVY = "101A2D"
NAVY_LIGHT = "19263C"
PANEL = "202F47"
PANEL_LIGHT = "263851"
WHITE = "F6F8FC"
MUTED = "A8B5C8"
TEAL = "45D6C1"
BLUE = "79A9FF"
AMBER = "FFC46B"
CORAL = "FF8D82"
GREEN = "8FE0A8"

SW, SH = 13.333, 7.5


def rgb(value: str) -> RGBColor:
    return RGBColor.from_string(value)


def set_background(slide, color: str = NAVY) -> None:
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = rgb(color)


def add_shape(slide, x, y, w, h, fill, *, line=None, radius=True):
    kind = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shape = slide.shapes.add_shape(
        kind, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    shape.line.fill.background() if line is None else None
    if line is not None:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(1)
    if radius:
        shape.adjustments[0] = 0.12
    return shape


def add_text(
    slide,
    text,
    x,
    y,
    w,
    h,
    *,
    size=16,
    color=WHITE,
    bold=False,
    font="Aptos",
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.MIDDLE,
    margin=0,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = box.text_frame
    frame.clear()
    frame.word_wrap = True
    frame.margin_left = Inches(margin)
    frame.margin_right = Inches(margin)
    frame.margin_top = Inches(margin)
    frame.margin_bottom = Inches(margin)
    frame.vertical_anchor = valign
    for index, line in enumerate(text.split("\n")):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.alignment = align
        paragraph.space_after = Pt(0)
        run = paragraph.add_run()
        run.text = line
        run.font.name = font
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = rgb(color)
    return box


def add_line(slide, x1, y1, x2, y2, color=TEAL, width=2):
    connector = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT,
        Inches(x1),
        Inches(y1),
        Inches(x2),
        Inches(y2),
    )
    connector.line.color.rgb = rgb(color)
    connector.line.width = Pt(width)
    return connector


def add_pill(slide, text, x, y, w, color=TEAL):
    add_shape(slide, x, y, w, 0.32, PANEL_LIGHT)
    add_text(slide, text.upper(), x + 0.1, y, w - 0.2, 0.32,
             size=8, color=color, bold=True)


def add_footer(slide, number):
    add_text(slide, "MYAPP  /  PRODUCT & PLATFORM OVERVIEW", 0.55, 7.12, 6.8, 0.2,
             size=8, color=MUTED, bold=True)
    add_text(slide, f"{number:02d}", 12.2, 7.08, 0.55, 0.25,
             size=9, color=TEAL, bold=True, align=PP_ALIGN.RIGHT)


def add_heading(slide, eyebrow, title, subtitle, number):
    add_pill(slide, eyebrow, 0.62, 0.48, min(2.4, max(1.25, len(eyebrow) * 0.095)))
    add_text(slide, title, 0.62, 0.96, 12.1, 0.58, size=28, bold=True)
    add_text(slide, subtitle, 0.65, 1.58, 11.9, 0.42, size=12, color=MUTED)
    add_footer(slide, number)


def add_card(slide, x, y, w, h, title, body, accent=TEAL, tag=None):
    add_shape(slide, x, y, w, h, PANEL)
    add_shape(slide, x, y, 0.06, h, accent, radius=False)
    if tag:
        add_pill(slide, tag, x + 0.22, y + 0.2, min(1.6, len(tag) * 0.09 + 0.35), accent)
        title_y = y + 0.66
    else:
        title_y = y + 0.26
    add_text(slide, title, x + 0.24, title_y, w - 0.45, 0.4,
             size=17, bold=True)
    add_text(slide, body, x + 0.24, title_y + 0.48, w - 0.48, h - (title_y - y) - 0.62,
             size=11, color=MUTED, valign=MSO_ANCHOR.TOP)


def build_deck() -> Presentation:
    prs = Presentation()
    prs.slide_width = Inches(SW)
    prs.slide_height = Inches(SH)
    blank = prs.slide_layouts[6]

    # 1 — Cover
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_pill(slide, "PRODUCT VISION  •  PLANNED ARCHITECTURE", 0.72, 0.72, 3.65, TEAL)
    add_text(slide, "Billing made\nclearer.", 0.72, 1.48, 6.2, 1.72,
             size=40, bold=True, valign=MSO_ANCHOR.TOP)
    add_text(slide, "A practical billing and business toolkit for\nindependent shops.", 0.76, 3.45, 5.7, 0.88,
             size=18, color=MUTED, valign=MSO_ANCHOR.TOP)
    add_shape(slide, 0.76, 4.7, 0.08, 0.78, TEAL, radius=False)
    add_text(slide, "Invoices  ·  Inventory  ·  Customers  ·  Insights",
             1.02, 4.68, 5.1, 0.8, size=13, color=WHITE, bold=True)
    # Decorative, editable dashboard composition
    add_shape(slide, 7.45, 0.85, 5.18, 5.85, NAVY_LIGHT)
    add_text(slide, "TODAY AT A GLANCE", 7.83, 1.2, 3.1, 0.25, size=9, color=MUTED, bold=True)
    add_text(slide, "Good morning 👋", 7.83, 1.58, 3.3, 0.45, size=20, bold=True)
    add_shape(slide, 7.83, 2.2, 2.15, 1.15, PANEL)
    add_text(slide, "TODAY'S SALES", 8.04, 2.38, 1.65, 0.2, size=8, color=MUTED, bold=True)
    add_text(slide, "₹ 24,850", 8.04, 2.68, 1.75, 0.4, size=19, color=TEAL, bold=True)
    add_shape(slide, 10.2, 2.2, 2.05, 1.15, PANEL)
    add_text(slide, "INVOICES", 10.4, 2.38, 1.65, 0.2, size=8, color=MUTED, bold=True)
    add_text(slide, "18", 10.4, 2.68, 1.6, 0.4, size=20, color=WHITE, bold=True)
    add_shape(slide, 7.83, 3.62, 4.42, 1.43, PANEL)
    add_text(slide, "WEEKLY SALES", 8.05, 3.82, 2.1, 0.22, size=8, color=MUTED, bold=True)
    bars = [0.42, 0.64, 0.52, 0.87, 0.7, 1.02, 0.82]
    for index, height in enumerate(bars):
        x = 8.1 + index * 0.54
        add_shape(slide, x, 4.78 - height, 0.27, height, TEAL if index == 5 else PANEL_LIGHT)
    add_text(slide, "MON       TUE       WED       THU       FRI       SAT       SUN",
             8.02, 4.83, 4.0, 0.15, size=6, color=MUTED)
    add_shape(slide, 7.83, 5.32, 4.42, 0.88, PANEL)
    add_shape(slide, 8.05, 5.53, 0.38, 0.38, TEAL)
    add_text(slide, "LOW STOCK", 8.62, 5.43, 1.35, 0.22, size=8, color=AMBER, bold=True)
    add_text(slide, "3 products need attention", 8.62, 5.7, 3.2, 0.22, size=10, color=WHITE)
    add_text(slide, "MYAPP", 0.76, 6.75, 1.2, 0.28, size=10, color=TEAL, bold=True)
    add_text(slide, "Concept deck  |  Based on the project README", 1.82, 6.75, 5.2, 0.28,
             size=9, color=MUTED)
    add_footer(slide, 1)

    # 2 — Why
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_heading(slide, "THE OPPORTUNITY", "Less admin. More clarity.",
                "Myapp is designed to replace scattered shop records with one dependable daily workflow.", 2)
    pain_items = [
        ("01", "Manual billing", "Slow checkout and avoidable calculation errors.", CORAL),
        ("02", "Disconnected records", "Customer balances, stock and invoices live in different places.", AMBER),
        ("03", "Limited visibility", "Hard to spot sales trends, low stock and pending payments.", BLUE),
    ]
    for i, (num, title, body, accent) in enumerate(pain_items):
        x = 0.68 + i * 4.22
        add_shape(slide, x, 2.45, 3.88, 2.05, PANEL)
        add_text(slide, num, x + 0.25, 2.68, 0.55, 0.4, size=19, color=accent, bold=True)
        add_text(slide, title, x + 0.25, 3.2, 3.3, 0.35, size=17, bold=True)
        add_text(slide, body, x + 0.25, 3.65, 3.25, 0.54, size=11, color=MUTED,
                 valign=MSO_ANCHOR.TOP)
    add_shape(slide, 0.68, 4.85, 11.92, 1.1, PANEL_LIGHT)
    add_text(slide, "THE MYAPP PROMISE", 0.98, 5.08, 2.1, 0.22, size=9, color=TEAL, bold=True)
    add_text(slide, "A simple flow from sale → invoice → payment → useful insight.",
             3.12, 5.02, 8.95, 0.42, size=18, bold=True)

    # 3 — Product capabilities
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_heading(slide, "PRODUCT", "One workspace for the shop",
                "Four connected capabilities support the everyday operations described in the roadmap.", 3)
    modules = [
        (0.68, 2.35, "01  BILLING", "Create print-ready invoices\nApply tax and discounts\nRecord cash, card, UPI or bank", TEAL),
        (6.78, 2.35, "02  CATALOG & STOCK", "Manage products and categories\nTrack stock levels\nSurface low-stock alerts", BLUE),
        (0.68, 4.25, "03  CUSTOMERS", "Keep customer profiles\nReview purchase history\nTrack outstanding balances", AMBER),
        (6.78, 4.25, "04  INSIGHTS", "Review sales summaries\nSee revenue and tax reports\nExport PDF or CSV reports", GREEN),
    ]
    for x, y, title, body, accent in modules:
        add_shape(slide, x, y, 5.86, 1.58, PANEL)
        add_shape(slide, x + 0.24, y + 0.3, 0.1, 0.96, accent)
        add_text(slide, title, x + 0.52, y + 0.25, 4.9, 0.35, size=15, color=accent, bold=True)
        add_text(slide, body, x + 0.52, y + 0.7, 5.0, 0.68, size=11, color=MUTED,
                 valign=MSO_ANCHOR.TOP)

    # 4 — AWS architecture
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_heading(slide, "PLATFORM BLUEPRINT", "A straightforward path to AWS",
                "Proposed deployment from the README — a modular REST application, not a deployed system.", 4)

    # Main service flow
    add_shape(slide, 0.68, 2.38, 1.68, 0.82, PANEL_LIGHT)
    add_text(slide, "SHOP TEAM", 0.85, 2.48, 1.35, 0.22, size=12, bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, "Browser / mobile", 0.85, 2.77, 1.35, 0.2, size=9, color=MUTED,
             align=PP_ALIGN.CENTER)
    add_shape(slide, 2.78, 2.38, 2.2, 0.82, PANEL)
    add_text(slide, "AMAZON CLOUDFRONT", 2.93, 2.49, 1.9, 0.2, size=10, color=TEAL,
             bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, "HTTPS entry / delivery", 2.93, 2.78, 1.9, 0.2, size=9, color=MUTED,
             align=PP_ALIGN.CENTER)
    add_shape(slide, 5.48, 2.38, 2.18, 0.82, PANEL)
    add_text(slide, "REACT FRONTEND", 5.63, 2.49, 1.9, 0.2, size=10, color=BLUE,
             bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, "Amazon S3 static site", 5.63, 2.78, 1.9, 0.2, size=9, color=MUTED,
             align=PP_ALIGN.CENTER)
    add_line(slide, 2.36, 2.79, 2.78, 2.79)
    add_line(slide, 4.98, 2.79, 5.48, 2.79)

    add_shape(slide, 2.78, 3.72, 2.2, 0.83, PANEL)
    add_text(slide, "APPLICATION LOAD BALANCER", 2.9, 3.84, 1.96, 0.2,
             size=8, color=AMBER, bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, "Routes API requests", 2.94, 4.13, 1.9, 0.2, size=9, color=MUTED,
             align=PP_ALIGN.CENTER)
    add_shape(slide, 5.48, 3.72, 2.18, 0.83, PANEL)
    add_text(slide, "NODE.JS / EXPRESS API", 5.63, 3.84, 1.9, 0.2,
             size=9, color=TEAL, bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, "ECS or Elastic Beanstalk", 5.63, 4.13, 1.9, 0.2,
             size=9, color=MUTED, align=PP_ALIGN.CENTER)
    add_line(slide, 6.58, 3.2, 6.58, 3.72, color=BLUE)
    add_line(slide, 4.98, 4.13, 5.48, 4.13, color=AMBER)

    # Data and operational services
    services = [
        (8.3, 2.35, "RDS PostgreSQL", "Business records", BLUE),
        (10.45, 2.35, "Amazon S3", "Invoices / files", GREEN),
        (8.3, 3.63, "Secrets Manager", "Credentials", AMBER),
        (10.45, 3.63, "CloudWatch", "Logs / metrics", CORAL),
    ]
    for x, y, title, detail, accent in services:
        add_shape(slide, x, y, 1.88, 0.92, PANEL)
        add_text(slide, title, x + 0.12, y + 0.15, 1.64, 0.23,
                 size=10, color=accent, bold=True, align=PP_ALIGN.CENTER)
        add_text(slide, detail, x + 0.12, y + 0.49, 1.64, 0.2,
                 size=8, color=MUTED, align=PP_ALIGN.CENTER)
    add_line(slide, 7.66, 4.12, 8.3, 2.82, color=BLUE)
    add_line(slide, 7.66, 4.18, 10.45, 2.82, color=GREEN)
    add_line(slide, 7.66, 4.24, 8.3, 4.08, color=AMBER)
    add_line(slide, 7.66, 4.3, 10.45, 4.08, color=CORAL)

    add_shape(slide, 0.68, 5.35, 11.65, 0.82, NAVY_LIGHT)
    add_text(slide, "DELIVERY", 0.95, 5.57, 1.1, 0.22, size=9, color=TEAL, bold=True)
    add_text(slide, "GitHub Actions  →  Terraform  →  AWS environment",
             2.1, 5.52, 5.6, 0.3, size=13, bold=True)
    add_text(slide, "Planned CI/CD + infrastructure provisioning", 7.75, 5.57, 4.0, 0.22,
             size=9, color=MUTED, align=PP_ALIGN.RIGHT)
    add_text(slide, "Architecture is indicative; the application and infrastructure are still planned.",
             0.75, 6.42, 11.5, 0.25, size=9, color=MUTED)

    # 5 — Design principles
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_heading(slide, "ENGINEERING", "Built for a reliable MVP",
                "The proposed stack keeps the first release understandable while leaving room to grow.", 5)
    stack = [
        ("WEB", "React · TypeScript\nTailwind CSS", BLUE),
        ("API", "Node.js · Express\nREST endpoints", TEAL),
        ("DATA", "PostgreSQL\nAmazon RDS", AMBER),
        ("CLOUD", "AWS · Terraform\nGitHub Actions", GREEN),
    ]
    for i, (label, body, accent) in enumerate(stack):
        x = 0.68 + i * 3.0
        add_shape(slide, x, 2.42, 2.68, 1.48, PANEL)
        add_text(slide, label, x + 0.22, 2.65, 2.2, 0.24, size=10, color=accent, bold=True)
        add_text(slide, body, x + 0.22, 3.02, 2.2, 0.58, size=14, bold=True,
                 valign=MSO_ANCHOR.TOP)
    add_text(slide, "FOUNDATION GUARDRAILS", 0.72, 4.38, 3.2, 0.26,
             size=10, color=TEAL, bold=True)
    guardrails = [
        ("Secure access", "Role-based permissions for owners and employees."),
        ("Protect data", "HTTPS, encryption, backups and least-privilege IAM."),
        ("Observe operations", "CloudWatch logs and metrics for the AWS workloads."),
    ]
    for i, (title, body) in enumerate(guardrails):
        y = 4.82 + i * 0.52
        add_shape(slide, 0.72, y + 0.08, 0.13, 0.13, TEAL)
        add_text(slide, title, 1.02, y, 2.0, 0.28, size=12, bold=True)
        add_text(slide, body, 3.0, y, 8.8, 0.28, size=11, color=MUTED)

    # 6 — Roadmap
    slide = prs.slides.add_slide(blank)
    set_background(slide)
    add_heading(slide, "NEXT STEPS", "From concept to shop-ready",
                "A sequenced MVP plan, adapted from the project roadmap.", 6)
    phases = [
        ("01", "FOUNDATION", "Monorepo & local setup\nDatabase schema\nAuth & roles", TEAL),
        ("02", "CORE WORKFLOWS", "Products & customers\nInvoices & payments\nReports & exports", BLUE),
        ("03", "RELEASE READINESS", "Automated tests\nContainerize & provision\nCI/CD, monitoring & launch", AMBER),
    ]
    for i, (number, title, body, accent) in enumerate(phases):
        x = 0.68 + i * 4.12
        add_shape(slide, x, 2.54, 3.8, 2.45, PANEL)
        add_text(slide, number, x + 0.26, 2.82, 0.7, 0.46, size=25, color=accent, bold=True)
        add_text(slide, title, x + 0.26, 3.45, 3.1, 0.28, size=11, color=accent, bold=True)
        add_text(slide, body, x + 0.26, 3.92, 3.2, 0.82, size=12, color=WHITE,
                 valign=MSO_ANCHOR.TOP)
        if i < 2:
            add_line(slide, x + 3.8, 3.72, x + 4.08, 3.72, color=accent, width=2)
    add_shape(slide, 0.68, 5.53, 11.98, 0.66, PANEL_LIGHT)
    add_text(slide, "MVP NORTH STAR", 0.95, 5.73, 1.55, 0.2, size=9, color=TEAL, bold=True)
    add_text(slide, "A shop can bill quickly, trust its records and understand what needs attention.",
             2.58, 5.67, 9.5, 0.3, size=13, bold=True)

    return prs


def main() -> None:
    presentation = build_deck()
    presentation.save(OUT)
    print(f"Created {OUT}")


if __name__ == "__main__":
    main()
