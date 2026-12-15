"""
Generate a complete, professional, realistic sample patient lab report PDF
using ReportLab with full clinical biomarker tables and vital signs.
"""

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def generate_sample_pdf(output_path="/Users/jaytailor/Desktop/MediAI/sample_patient_lab_report.pdf"):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0F172A'),
        alignment=1
    )
    subtitle_style = ParagraphStyle(
        'SubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#475569'),
        alignment=1
    )
    section_title = ParagraphStyle(
        'SecTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor('#0284C7'),
    )
    cell_style = ParagraphStyle(
        'Cell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#1E293B')
    )
    cell_bold = ParagraphStyle(
        'CellBold',
        parent=cell_style,
        fontName='Helvetica-Bold'
    )
    alert_high = ParagraphStyle(
        'AlertHigh',
        parent=cell_style,
        fontName='Helvetica-Bold',
        textColor=colors.HexColor('#DC2626')
    )
    alert_low = ParagraphStyle(
        'AlertLow',
        parent=cell_style,
        fontName='Helvetica-Bold',
        textColor=colors.HexColor('#D97706')
    )
    alert_normal = ParagraphStyle(
        'AlertNormal',
        parent=cell_style,
        fontName='Helvetica',
        textColor=colors.HexColor('#16A34A')
    )

    elements = []

    # Header
    elements.append(Paragraph("METROPOLIS CENTRAL DIAGNOSTIC & PATHOLOGY LABS", title_style))
    elements.append(Paragraph("NABL & ISO 15189 Certified Healthcare Facility | Branch: Ring Road, Surat, Gujarat - 395002", subtitle_style))
    elements.append(Paragraph("Phone: +91 261 2478900 | Emergency Support: 1800-209-4500 | Web: www.metropolisindia.com", subtitle_style))
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284C7'), spaceAfter=8))

    # Patient Demographics Table
    demo_data = [
        [
            Paragraph("<b>Patient Name:</b> Rajesh K. Sharma", cell_style),
            Paragraph("<b>Patient ID / MRN:</b> MED-SRT-894210", cell_style)
        ],
        [
            Paragraph("<b>Age / Gender:</b> 54 Yrs / Male", cell_style),
            Paragraph("<b>Referring Doctor:</b> Dr. Arvind Mehta, MD", cell_style)
        ],
        [
            Paragraph("<b>Date of Collection:</b> 22/11/2026 08:30 AM", cell_style),
            Paragraph("<b>Date of Report:</b> 22/11/2026 04:15 PM", cell_style)
        ],
        [
            Paragraph("<b>Clinical Vitals:</b> BP: 146/92 mmHg | HR: 88 bpm | SpO2: 95% | BMI: 29.8", cell_style),
            Paragraph("<b>Sample Type:</b> Whole Blood & Serum (Fasting)", cell_style)
        ]
    ]
    t_demo = Table(demo_data, colWidths=[270, 270])
    t_demo.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    elements.append(t_demo)
    elements.append(Spacer(1, 10))

    # Test Results Table Header
    elements.append(Paragraph("COMPREHENSIVE CLINICAL BIOCHEMISTRY & PATHOLOGY PANEL", section_title))
    elements.append(Spacer(1, 4))

    table_data = [
        [
            Paragraph("<b>Investigation / Test Description</b>", cell_bold),
            Paragraph("<b>Observed Value</b>", cell_bold),
            Paragraph("<b>Units</b>", cell_bold),
            Paragraph("<b>Biological Reference</b>", cell_bold),
            Paragraph("<b>Status</b>", cell_bold),
        ],
        # Glycemic
        [
            Paragraph("Fasting Blood Glucose (FBS)", cell_style),
            Paragraph("<b>158.0</b>", cell_bold),
            Paragraph("mg/dL", cell_style),
            Paragraph("70.0 - 99.0", cell_style),
            Paragraph("HIGH [ALERT]", alert_high),
        ],
        [
            Paragraph("Glycated Hemoglobin (HbA1c)", cell_style),
            Paragraph("<b>7.8</b>", cell_bold),
            Paragraph("%", cell_style),
            Paragraph("4.0 - 5.6", cell_style),
            Paragraph("HIGH [ALERT]", alert_high),
        ],
        # Hematology
        [
            Paragraph("Total Hemoglobin (Hb)", cell_style),
            Paragraph("<b>11.2</b>", cell_bold),
            Paragraph("g/dL", cell_style),
            Paragraph("13.0 - 17.0", cell_style),
            Paragraph("LOW [ANEMIA]", alert_low),
        ],
        [
            Paragraph("White Blood Cell Count (WBC)", cell_style),
            Paragraph("<b>8,400</b>", cell_style),
            Paragraph("/cumm", cell_style),
            Paragraph("4,000 - 11,000", cell_style),
            Paragraph("NORMAL", alert_normal),
        ],
        # Renal Function
        [
            Paragraph("Serum Creatinine", cell_style),
            Paragraph("<b>1.65</b>", cell_bold),
            Paragraph("mg/dL", cell_style),
            Paragraph("0.6 - 1.2", cell_style),
            Paragraph("ELEVATED", alert_high),
        ],
        [
            Paragraph("Blood Urea Nitrogen (BUN)", cell_style),
            Paragraph("<b>24.0</b>", cell_style),
            Paragraph("mg/dL", cell_style),
            Paragraph("7.0 - 20.0", cell_style),
            Paragraph("HIGH", alert_high),
        ],
        [
            Paragraph("Serum Sodium (Na+)", cell_style),
            Paragraph("<b>137.0</b>", cell_style),
            Paragraph("mEq/L", cell_style),
            Paragraph("135.0 - 145.0", cell_style),
            Paragraph("NORMAL", alert_normal),
        ],
        [
            Paragraph("Serum Potassium (K+)", cell_style),
            Paragraph("<b>4.4</b>", cell_style),
            Paragraph("mEq/L", cell_style),
            Paragraph("3.5 - 5.1", cell_style),
            Paragraph("NORMAL", alert_normal),
        ],
        # Lipid Panel
        [
            Paragraph("Total Cholesterol", cell_style),
            Paragraph("<b>224.0</b>", cell_style),
            Paragraph("mg/dL", cell_style),
            Paragraph("125.0 - 200.0", cell_style),
            Paragraph("BORDERLINE HIGH", alert_high),
        ],
        [
            Paragraph("LDL (Bad Cholesterol)", cell_style),
            Paragraph("<b>142.0</b>", cell_style),
            Paragraph("mg/dL", cell_style),
            Paragraph("50.0 - 100.0", cell_style),
            Paragraph("HIGH", alert_high),
        ],
        # Clinical Vitals recorded at intake
        [
            Paragraph("Blood Pressure (Systolic / Diastolic)", cell_style),
            Paragraph("<b>146 / 92</b>", cell_bold),
            Paragraph("mmHg", cell_style),
            Paragraph("< 120 / 80", cell_style),
            Paragraph("STAGE 2 HTN", alert_high),
        ],
        [
            Paragraph("Heart Rate (Pulse)", cell_style),
            Paragraph("<b>88</b>", cell_style),
            Paragraph("bpm", cell_style),
            Paragraph("60 - 100", cell_style),
            Paragraph("NORMAL", alert_normal),
        ],
        [
            Paragraph("Oxygen Saturation (SpO2)", cell_style),
            Paragraph("<b>95</b>", cell_style),
            Paragraph("%", cell_style),
            Paragraph("95 - 100", cell_style),
            Paragraph("NORMAL", alert_normal),
        ],
        [
            Paragraph("Body Mass Index (BMI)", cell_style),
            Paragraph("<b>29.8</b>", cell_style),
            Paragraph("kg/m2", cell_style),
            Paragraph("18.5 - 24.9", cell_style),
            Paragraph("OVERWEIGHT", alert_low),
        ],
    ]

    t_results = Table(table_data, colWidths=[180, 80, 70, 110, 100])
    t_results.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0284C7')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    elements.append(t_results)
    elements.append(Spacer(1, 10))

    # Notes & Clinical Interpretations
    elements.append(Paragraph("CLINICAL IMPRESSIONS & RECOMMENDATIONS", section_title))
    elements.append(Paragraph(
        "1. <b>Elevated Fasting Glucose (158 mg/dL) & HbA1c (7.8%):</b> Indicative of Uncontrolled Type 2 Diabetes Mellitus.<br/>"
        "2. <b>Elevated Serum Creatinine (1.65 mg/dL) & BUN (24.0 mg/dL):</b> Suggests Moderate Renal Impairment / Early Diabetic Nephropathy.<br/>"
        "3. <b>Hypertension Stage 2 (146/92 mmHg):</b> Requires close clinical monitoring and anti-hypertensive regimen review.<br/>"
        "4. <b>Mild Anemia (Hemoglobin 11.2 g/dL):</b> Iron profile recommended.",
        cell_style
    ))
    elements.append(Spacer(1, 12))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#CBD5E1'), spaceAfter=6))
    elements.append(Paragraph(
        "<b>Attending Pathologist:</b> Dr. Sunita Kulkarni, MBBS, MD (Pathology) | MediAI Certified Digital Lab Integration",
        subtitle_style
    ))

    doc.build(elements)
    print(f"✅ Generated sample PDF report at: {output_path}")

if __name__ == "__main__":
    generate_sample_pdf()
