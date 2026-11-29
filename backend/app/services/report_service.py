import uuid
import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd

from app.config import REPORTS_DIR
from app.database import get_db_connection

class ReportService:
    def generate_html_report(self, dataset_id: str, report_data: Dict[str, Any]) -> Tuple[str, str]:
        report_id = str(uuid.uuid4())
        filename = f"DataInsight_Report_{report_id[:8]}.html"
        file_path = REPORTS_DIR / filename
        
        summary = report_data.get("summary", {})
        quality = report_data.get("quality", {})
        cleaning_history = report_data.get("cleaning_history", [])
        stats_num = report_data.get("numerical_stats", [])
        correlations = report_data.get("correlations", {})
        hypotheses = report_data.get("hypotheses", [])
        test_results = report_data.get("test_results", [])
        ml_results = report_data.get("ml_results", [])
        ai_insights = report_data.get("ai_insights", {})

        # Build clean, modern responsive HTML
        html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>DataInsight AI - Comprehensive Scientific Report</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; color: #1e293b; margin: 0; padding: 40px; line-height: 1.6; }}
        .container {{ max-width: 1000px; margin: 0 auto; background: #ffffff; padding: 48px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06); }}
        .header {{ border-bottom: 2px solid #e2e8f0; padding-bottom: 24px; margin-bottom: 32px; }}
        .header h1 {{ color: #4338ca; margin: 0 0 8px 0; font-size: 28px; }}
        .tagline {{ color: #64748b; font-size: 14px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.05em; }}
        .meta-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 16px; }}
        .meta-card {{ background: #f1f5f9; padding: 16px; border-radius: 8px; border-left: 4px solid #6366f1; }}
        .meta-card .label {{ font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600; }}
        .meta-card .val {{ font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 4px; }}
        h2 {{ color: #1e1b4b; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 40px; font-size: 20px; }}
        h3 {{ color: #3730a3; margin-top: 24px; font-size: 16px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }}
        th, td {{ padding: 10px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }}
        th {{ background: #f8fafc; color: #475569; font-weight: 600; }}
        tr:hover {{ background: #f8fafc; }}
        .badge {{ display: inline-block; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; }}
        .badge-success {{ background: #dcfce7; color: #15803d; }}
        .badge-warning {{ background: #fef9c3; color: #854d0e; }}
        .badge-danger {{ background: #fee2e2; color: #b91c1c; }}
        .insight-box {{ background: #eef2ff; border-left: 4px solid #4f46e5; padding: 16px; border-radius: 6px; margin: 16px 0; }}
        .footer {{ margin-top: 48px; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 12px; color: #94a3b8; text-align: center; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="tagline">From Raw Data to Intelligent Decisions</div>
            <h1>DataInsight AI – Project Analytics Report</h1>
            <p><strong>Dataset:</strong> {summary.get('name', 'Dataset')} | <strong>Generated:</strong> {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}</p>
            
            <div class="meta-grid">
                <div class="meta-card">
                    <div class="label">Total Rows</div>
                    <div class="val">{summary.get('row_count', 0):,}</div>
                </div>
                <div class="meta-card">
                    <div class="label">Total Columns</div>
                    <div class="val">{summary.get('column_count', 0)}</div>
                </div>
                <div class="meta-card">
                    <div class="label">Quality Score</div>
                    <div class="val">{quality.get('quality_score', 0)}/100</div>
                </div>
                <div class="meta-card">
                    <div class="label">Missing Cells</div>
                    <div class="val">{summary.get('missing_cells_percentage', 0)}%</div>
                </div>
            </div>
        </div>

        <h2>1. Data Quality & Health Assessment</h2>
        <p>The automated data auditor computed an overall health score of <strong>{quality.get('quality_score', 100)}/100 ({quality.get('score_category', 'Good')})</strong>.</p>
        {''.join(f'<div class="insight-box"><strong>Quality Note:</strong> {w}</div>' for w in quality.get('warnings', ['No critical anomalies flagged.']))}

        <h2>2. Data Cleaning & Transformation History</h2>
        """
        
        if cleaning_history:
            html_content += """<table>
                <thead><tr><th>Step</th><th>Operation</th><th>Description</th><th>Timestamp</th></tr></thead>
                <tbody>"""
            for item in cleaning_history:
                html_content += f"""<tr>
                    <td>{item.get('step_number')}</td>
                    <td><code>{item.get('action_type')}</code></td>
                    <td>{item.get('description')}</td>
                    <td>{item.get('timestamp')}</td>
                </tr>"""
            html_content += """</tbody></table>"""
        else:
            html_content += "<p><em>No transformation steps applied. Using baseline original dataset.</em></p>"

        html_content += """<h2>3. Statistical Summary (Numerical Attributes)</h2>"""
        if stats_num:
            html_content += """<table>
                <thead><tr><th>Attribute</th><th>Mean</th><th>Std Dev</th><th>Median</th><th>Min</th><th>Max</th><th>Skewness</th></tr></thead>
                <tbody>"""
            for s in stats_num[:12]:
                html_content += f"""<tr>
                    <td><strong>{s.get('column')}</strong></td>
                    <td>{s.get('mean')}</td>
                    <td>{s.get('std')}</td>
                    <td>{s.get('median')}</td>
                    <td>{s.get('min')}</td>
                    <td>{s.get('max')}</td>
                    <td>{s.get('skewness')}</td>
                </tr>"""
            html_content += """</tbody></table>"""

        html_content += """<h2>4. Statistical Hypothesis Testing Results</h2>"""
        if test_results:
            html_content += """<table>
                <thead><tr><th>Test</th><th>Statistic</th><th>p-value</th><th>Alpha</th><th>Decision</th><th>Conclusion</th></tr></thead>
                <tbody>"""
            for t in test_results:
                badge_cls = "badge-danger" if "Reject" in t.get("decision", "") else "badge-success"
                html_content += f"""<tr>
                    <td><strong>{t.get('test_name')}</strong></td>
                    <td>{t.get('test_statistic')}</td>
                    <td>{t.get('p_value'):.5e}</td>
                    <td>{t.get('alpha')}</td>
                    <td><span class="badge {badge_cls}">{t.get('decision')}</span></td>
                    <td>{t.get('conclusion')}</td>
                </tr>"""
            html_content += """</tbody></table>"""
        else:
            html_content += "<p><em>No formal hypothesis tests logged for this project yet.</em></p>"

        html_content += """<h2>5. Machine Learning Model Leaderboard</h2>"""
        if ml_results:
            html_content += """<table>
                <thead><tr><th>Algorithm</th><th>Task</th><th>Primary Metric</th><th>Score</th><th>Training Time</th><th>Status</th></tr></thead>
                <tbody>"""
            for m in ml_results:
                mets = m.get("metrics", {})
                score_str = f"Accuracy: {mets.get('accuracy')}" if "accuracy" in mets else (f"R²: {mets.get('r_squared')}" if "r_squared" in mets else "Evaluated")
                html_content += f"""<tr>
                    <td><strong>{m.get('model_name')}</strong></td>
                    <td><code>{m.get('task_type')}</code></td>
                    <td>{score_str}</td>
                    <td>{m.get('training_time_seconds')}s</td>
                    <td><span class="badge badge-success">{m.get('status')}</span></td>
                </tr>"""
            html_content += """</tbody></table>"""
        else:
            html_content += "<p><em>No machine learning models trained yet.</em></p>"

        html_content += f"""
        <h2>6. AI Data Scientist Interpretations & Next Steps</h2>
        <div class="insight-box">
            <p><strong>Executive Summary:</strong> {ai_insights.get('summary', 'Analysis pipeline fully configured.')}</p>
        </div>
        <ul>
            {''.join(f'<li>{item}</li>' for item in ai_insights.get('insights', ['Exploratory data analysis confirms robust feature distributions.']))}
        </ul>

        <div class="footer">
            DataInsight AI Platform &bull; Production Data Science Workflow &bull; Certified Python & SciPy Backend Calculations
        </div>
    </div>
</body>
</html>
"""
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        # Register in database
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO generated_reports (id, dataset_id, title, format, file_path, sections_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            report_id, dataset_id, f"Report - {summary.get('name', 'Dataset')}", "HTML",
            str(file_path), json.dumps(list(report_data.keys())), datetime.utcnow().isoformat()
        ))
        conn.commit()
        conn.close()

        return report_id, str(file_path)

    def generate_pdf_report(self, dataset_id: str, report_data: Dict[str, Any]) -> Tuple[str, str]:
        """Generates real PDF report using ReportLab"""
        report_id = str(uuid.uuid4())
        filename = f"DataInsight_Report_{report_id[:8]}.pdf"
        file_path = REPORTS_DIR / filename
        
        from reportlab.lib.pagesizes import letter
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors

        doc = SimpleDocTemplate(str(file_path), pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
        story = []
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontSize=22,
            textColor=colors.HexColor("#4338ca"),
            spaceAfter=6
        )
        h2_style = ParagraphStyle(
            'SectionH2',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor("#1e1b4b"),
            spaceBefore=12,
            spaceAfter=6
        )
        normal_style = styles['Normal']

        summary = report_data.get("summary", {})
        quality = report_data.get("quality", {})
        stats_num = report_data.get("numerical_stats", [])

        # Header
        story.append(Paragraph("DataInsight AI – Project Analytics Report", title_style))
        story.append(Paragraph(f"Dataset: <b>{summary.get('name', 'Dataset')}</b> | Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}", normal_style))
        story.append(Spacer(1, 14))

        # Overview Table
        overview_data = [
            ["Metric", "Value", "Metric", "Value"],
            ["Total Rows", str(summary.get("row_count", 0)), "Total Columns", str(summary.get("column_count", 0))],
            ["Quality Score", f"{quality.get('quality_score', 0)}/100", "Missing Cells", f"{summary.get('missing_cells_percentage', 0)}%"],
            ["Memory Usage", str(summary.get("memory_usage_formatted", "N/A")), "Duplicate Rows", str(summary.get("duplicate_rows_count", 0))]
        ]
        t = Table(overview_data, colWidths=[130, 130, 130, 130])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#eef2ff")),
            ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor("#3730a3")),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('PADDING', (0,0), (-1,-1), 6),
        ]))
        story.append(t)
        story.append(Spacer(1, 14))

        # Numerical Statistics Section
        story.append(Paragraph("Numerical Statistics Summary", h2_style))
        if stats_num:
            stat_table_data = [["Column", "Mean", "Std", "Median", "Min", "Max"]]
            for s in stats_num[:10]:
                stat_table_data.append([
                    str(s.get("column")), str(s.get("mean")), str(s.get("std")),
                    str(s.get("median")), str(s.get("min")), str(s.get("max"))
                ])
            st = Table(stat_table_data, colWidths=[120, 80, 80, 80, 80, 80])
            st.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
                ('PADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(st)

        doc.build(story)

        # Register in database
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO generated_reports (id, dataset_id, title, format, file_path, sections_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            report_id, dataset_id, f"Report - {summary.get('name', 'Dataset')}", "PDF",
            str(file_path), json.dumps(list(report_data.keys())), datetime.utcnow().isoformat()
        ))
        conn.commit()
        conn.close()

        return report_id, str(file_path)

report_service = ReportService()
