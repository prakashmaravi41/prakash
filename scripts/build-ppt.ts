import fs from 'node:fs';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

const SCRATCH_DIR =
  'C:\\Users\\praka\\.gemini\\antigravity\\brain\\57789062-a6ab-48f3-8006-d8ca3045ab38\\scratch';
const OVERVIEW_IMG = path.join(SCRATCH_DIR, 'screen_overview.png');
const OPTIMIZATIONS_IMG = path.join(SCRATCH_DIR, 'screen_optimizations.png');
const OUT_PATH = path.resolve(process.cwd(), 'Multi_Cloud_Cost_Optimization_Dashboard.pptx');

const C = {
  bg: 'FFFFFF',
  navy: '0B3B8C',
  blue: '1D4ED8',
  ice: 'EEF4FF',
  iceAlt: 'F8FAFC',
  border: '93C5FD',
  borderDark: '1E3A8A',
  ink: '0F172A',
  muted: '475569',
  subtle: '64748B',
  line: 'CBD5E1',
  green: '059669',
  greenBg: 'ECFDF5',
  amber: 'D97706',
  amberBg: 'FFFBEB',
  rose: 'DC2626',
  roseBg: 'FEF2F2',
  white: 'FFFFFF',
};

const FONT = 'Calibri';
const TOTAL_SLIDES = 24;

function addHeaderAndFooter(
  slide: PptxGenJS.Slide,
  title: string,
  slideNum: number,
  subtitle?: string,
) {
  slide.background = { color: C.bg };

  // Top subtle accent strip
  slide.addShape('rect', {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.08,
    fill: { color: C.navy },
    line: { color: C.navy, width: 0 },
  });

  // Left accent pill
  slide.addShape('rect', {
    x: 0.55,
    y: 0.3,
    w: 0.1,
    h: subtitle ? 0.62 : 0.44,
    fill: { color: C.navy },
    line: { color: C.navy, width: 0 },
  });

  slide.addText(title, {
    x: 0.78,
    y: 0.25,
    w: 11.8,
    h: 0.48,
    fontFace: FONT,
    fontSize: 24,
    bold: true,
    color: C.navy,
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.78,
      y: 0.7,
      w: 11.8,
      h: 0.26,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.muted,
    });
  }

  // Divider line
  slide.addShape('line', {
    x: 0.55,
    y: 1.03,
    w: 12.23,
    h: 0,
    line: { color: C.line, width: 1 },
  });

  // Bottom details footer bar
  slide.addShape('line', {
    x: 0.55,
    y: 6.96,
    w: 12.23,
    h: 0,
    line: { color: C.line, width: 1 },
  });

  slide.addText('Multi-Cloud Cost Optimization Dashboard  |  Major Project (B.Tech CSE)', {
    x: 0.55,
    y: 7.03,
    w: 5.2,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.navy,
  });

  slide.addText(
    'Guided by: Ms. Kavita Varma  |  NRI Institute of Information Science & Technology, Bhopal',
    {
      x: 5.5,
      y: 7.03,
      w: 6.1,
      h: 0.3,
      fontFace: FONT,
      fontSize: 9.5,
      color: C.muted,
      align: 'center',
    },
  );

  slide.addText(`${slideNum} / ${TOTAL_SLIDES}`, {
    x: 11.75,
    y: 7.03,
    w: 1.03,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.navy,
    align: 'right',
  });
}

function addNumberedCard(
  slide: PptxGenJS.Slide,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    num: string;
    heading: string;
    body: string;
  },
) {
  slide.addShape('roundRect', {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    rectRadius: 0.08,
    fill: { color: C.ice },
    line: { color: C.border, width: 1 },
  });

  // Number circle
  slide.addShape('ellipse', {
    x: opts.x + 0.16,
    y: opts.y + 0.16,
    w: 0.36,
    h: 0.36,
    fill: { color: C.navy },
    line: { color: C.navy, width: 0 },
  });
  slide.addText(opts.num, {
    x: opts.x + 0.16,
    y: opts.y + 0.16,
    w: 0.36,
    h: 0.36,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.white,
    align: 'center',
    valign: 'middle',
  });

  slide.addText(opts.heading, {
    x: opts.x + 0.62,
    y: opts.y + 0.15,
    w: opts.w - 0.76,
    h: 0.34,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    color: C.navy,
    valign: 'middle',
  });

  slide.addText(opts.body, {
    x: opts.x + 0.62,
    y: opts.y + 0.52,
    w: opts.w - 0.78,
    h: opts.h - 0.62,
    fontFace: FONT,
    fontSize: 11.5,
    color: C.ink,
    valign: 'top',
  });
}

function addStickFigure(slide: PptxGenJS.Slide, cx: number, cy: number, label: string) {
  // Head
  slide.addShape('ellipse', {
    x: cx - 0.18,
    y: cy,
    w: 0.36,
    h: 0.36,
    fill: { color: C.white },
    line: { color: C.navy, width: 2.2 },
  });
  // Torso
  slide.addShape('line', {
    x: cx,
    y: cy + 0.36,
    w: 0,
    h: 0.55,
    line: { color: C.navy, width: 2.2 },
  });
  // Arms
  slide.addShape('line', {
    x: cx - 0.28,
    y: cy + 0.54,
    w: 0.56,
    h: 0,
    line: { color: C.navy, width: 2.2 },
  });
  // Left leg
  slide.addShape('line', {
    x: cx,
    y: cy + 0.91,
    w: -0.24,
    h: 0.38,
    line: { color: C.navy, width: 2.2 },
  });
  // Right leg
  slide.addShape('line', {
    x: cx,
    y: cy + 0.91,
    w: 0.24,
    h: 0.38,
    line: { color: C.navy, width: 2.2 },
  });
  slide.addText(label, {
    x: cx - 0.85,
    y: cy + 1.35,
    w: 1.7,
    h: 0.35,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.ink,
    align: 'center',
  });
}

async function buildPresentation() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Prakash Maravi & Team';
  pptx.company = 'NRI Institute of Information Science & Technology, Bhopal';
  pptx.subject = 'Multi-Cloud Cost Optimization Dashboard';
  pptx.title = 'Multi-Cloud Cost Optimization Dashboard (CloudPulse FinOps)';

  // =========================================================================
  // SLIDE 1: TITLE SLIDE
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bg };

    // Top navy banner
    s.addShape('rect', {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.22,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });

    // Left vertical accent
    s.addShape('rect', {
      x: 0.75,
      y: 1.05,
      w: 0.14,
      h: 2.45,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });

    s.addText('MAJOR PROJECT  |  B.TECH COMPUTER SCIENCE & ENGINEERING', {
      x: 1.1,
      y: 1.05,
      w: 11.4,
      h: 0.36,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: C.blue,
    });

    s.addText('Multi-Cloud Cost Optimization\nDashboard', {
      x: 1.1,
      y: 1.5,
      w: 11.4,
      h: 1.45,
      fontFace: FONT,
      fontSize: 40,
      bold: true,
      color: C.navy,
    });

    s.addText(
      'Unified FinOps Platform for AWS, Microsoft Azure & Google Cloud (CloudPulse FinOps)',
      {
        x: 1.1,
        y: 3.05,
        w: 11.2,
        h: 0.45,
        fontFace: FONT,
        fontSize: 16,
        color: C.muted,
      },
    );

    // Bottom Details Card
    s.addShape('roundRect', {
      x: 0.75,
      y: 4.15,
      w: 11.83,
      h: 2.65,
      rectRadius: 0.1,
      fill: { color: C.ice },
      line: { color: C.border, width: 1.2 },
    });

    s.addText('Submitted By:', {
      x: 1.05,
      y: 4.35,
      w: 5.5,
      h: 0.3,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: C.navy,
    });

    s.addText(
      [
        { text: '•  Prakash Maravi       —  0115CS231071\n', options: { fontSize: 12.5, color: C.ink } },
        { text: '•  Kapil Baghel           —  0115CS231053\n', options: { fontSize: 12.5, color: C.ink } },
        { text: '•  Nikki Kumari           —  0115CS231064\n', options: { fontSize: 12.5, color: C.ink } },
        { text: '•  Piyush Rahangdale  —  0115CS231070', options: { fontSize: 12.5, color: C.ink } },
      ],
      {
        x: 1.05,
        y: 4.72,
        w: 5.9,
        h: 1.55,
        fontFace: FONT,
      },
    );

    s.addShape('line', {
      x: 7.25,
      y: 4.4,
      w: 0,
      h: 1.85,
      line: { color: C.border, width: 1.2 },
    });

    s.addText('Guided By:', {
      x: 7.55,
      y: 4.4,
      w: 4.7,
      h: 0.3,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: C.navy,
    });
    s.addText('Ms. Kavita Varma\nDepartment of Computer Science & Engineering', {
      x: 7.55,
      y: 4.75,
      w: 4.7,
      h: 0.6,
      fontFace: FONT,
      fontSize: 13,
      color: C.ink,
    });

    s.addText('NRI Institute of Information Science & Technology, Bhopal', {
      x: 7.55,
      y: 5.55,
      w: 4.7,
      h: 0.55,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.navy,
    });

    s.addText('Major Project  |  B.Tech Computer Science & Engineering  |  2026', {
      x: 0.75,
      y: 6.98,
      w: 11.83,
      h: 0.3,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.subtle,
      align: 'center',
    });
  }

  // =========================================================================
  // SLIDE 2: CONTENTS
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Contents', 2);

    const topics = [
      ['1', 'Introduction'],
      ['2', 'Problem Statement'],
      ['3', 'Objectives'],
      ['4', 'Proposed Solution'],
      ['5', 'Scope'],
      ['6', 'System Design'],
      ['7', 'Technologies Used'],
      ['8', 'Working Screens'],
      ['9', 'Optimization & Anomaly Security'],
      ['10', 'Testing'],
      ['11', 'Advantages & Future Scope'],
      ['12', 'Conclusion'],
    ];

    topics.forEach(([num, label], i) => {
      const col = i < 6 ? 0 : 1;
      const row = i % 6;
      const x = col === 0 ? 0.75 : 6.85;
      const y = 1.32 + row * 0.88;

      s.addShape('roundRect', {
        x,
        y,
        w: 5.7,
        h: 0.7,
        rectRadius: 0.08,
        fill: { color: C.ice },
        line: { color: C.border, width: 1 },
      });

      s.addShape('roundRect', {
        x: x + 0.14,
        y: y + 0.14,
        w: 0.44,
        h: 0.42,
        rectRadius: 0.06,
        fill: { color: C.navy },
        line: { color: C.navy, width: 0 },
      });
      s.addText(num, {
        x: x + 0.14,
        y: y + 0.14,
        w: 0.44,
        h: 0.42,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.white,
        align: 'center',
        valign: 'middle',
      });

      s.addText(label, {
        x: x + 0.72,
        y: y + 0.12,
        w: 4.8,
        h: 0.46,
        fontFace: FONT,
        fontSize: 15,
        bold: true,
        color: C.ink,
        valign: 'middle',
      });
    });
  }

  // =========================================================================
  // SLIDE 3: INTRODUCTION
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Introduction', 3);

    s.addShape('roundRect', {
      x: 0.65,
      y: 1.25,
      w: 12.03,
      h: 3.15,
      rectRadius: 0.1,
      fill: { color: C.iceAlt },
      line: { color: C.line, width: 1 },
    });

    s.addText(
      [
        {
          text: '•  Modern organizations run workloads across multiple cloud providers — AWS, Microsoft Azure, and GCP.\n\n',
          options: { fontSize: 15, color: C.ink },
        },
        {
          text: '•  Each provider uses different billing schemas, SKU names, and pricing models (On-Demand, Savings Plans, RIs, CUDs).\n\n',
          options: { fontSize: 15, color: C.ink },
        },
        {
          text: '•  Checking separate consoles manually wastes engineering time and hides idle resources and cost spikes.\n\n',
          options: { fontSize: 15, color: C.ink },
        },
        {
          text: '•  Our dashboard (CloudPulse FinOps) unifies multi-cloud billing, detects waste automatically, and calculates exact savings.',
          options: { fontSize: 15, bold: true, color: C.navy },
        },
      ],
      { x: 0.95, y: 1.45, w: 11.4, h: 2.8, fontFace: FONT },
    );

    const highlights = [
      ['Unified', 'One dashboard for AWS, Azure, and GCP billing'],
      ['Automated', 'Rightsizing, idle cleanup & Z-score spike alerts'],
      ['Actionable', 'Real-time ROI simulator & SQLite savings tracking'],
    ];

    highlights.forEach(([title, desc], idx) => {
      const x = 0.65 + idx * 4.1;
      s.addShape('roundRect', {
        x,
        y: 4.7,
        w: 3.83,
        h: 1.9,
        rectRadius: 0.1,
        fill: { color: C.ice },
        line: { color: C.border, width: 1.2 },
      });
      s.addText(title, {
        x: x + 0.2,
        y: 4.92,
        w: 3.43,
        h: 0.5,
        fontFace: FONT,
        fontSize: 22,
        bold: true,
        color: C.navy,
      });
      s.addText(desc, {
        x: x + 0.2,
        y: 5.48,
        w: 3.43,
        h: 0.9,
        fontFace: FONT,
        fontSize: 13,
        color: C.ink,
      });
    });
  }

  // =========================================================================
  // SLIDE 4: PROBLEM STATEMENT
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Problem Statement', 4);

    const problems = [
      ['1', 'Fragmented Billing', 'AWS, Azure & GCP use incompatible service names and billing consoles.'],
      ['2', 'Idle & Zombie Assets', 'Unattached EBS volumes, idle NAT gateways & load balancers incur silent fees.'],
      ['3', 'Over-Provisioned VMs', 'Compute and DB instances run at <20% P95 CPU while billed at full tier.'],
      ['4', 'Late Spike Discovery', 'Runaway GPU jobs or egress loops go unnoticed until month-end invoices.'],
      ['5', 'Manual Commitment Math', 'Comparing 1-yr/3-yr Savings Plans, Azure RIs & GCP CUDs is error-prone.'],
      ['6', 'Weak Budget Control', 'Untagged resources break team cost allocation and budget thresholds.'],
    ];

    problems.forEach(([num, h, b], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      addNumberedCard(s, {
        x: 0.65 + col * 4.1,
        y: 1.25 + row * 2.25,
        w: 3.83,
        h: 2.0,
        num,
        heading: h,
        body: b,
      });
    });

    s.addShape('roundRect', {
      x: 0.65,
      y: 5.95,
      w: 12.03,
      h: 0.72,
      rectRadius: 0.08,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });
    s.addText(
      'Our aim: make multi-cloud cost monitoring unified, automated, and financially optimized.',
      {
        x: 0.85,
        y: 5.95,
        w: 11.63,
        h: 0.72,
        fontFace: FONT,
        fontSize: 15,
        bold: true,
        color: C.white,
        align: 'center',
        valign: 'middle',
      },
    );
  }

  // =========================================================================
  // SLIDE 5: OBJECTIVES
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Objectives', 5);

    const objectives = [
      ['1', 'Normalize Multi-Cloud Data', 'Map AWS, Azure & GCP services into FOCUS-aligned FinOps categories.'],
      ['2', 'Automate Rightsizing', 'Analyze 30-day CPU/Memory P95 telemetry to suggest smaller SKUs.'],
      ['3', 'Detect Idle & Cold Waste', 'Flag unattached disks, idle gateways, and hot storage ready for tiering.'],
      ['4', 'Catch Spikes Early', 'Use a 14-day rolling Z-score detector to raise real-time anomaly alerts.'],
      ['5', 'Simulate Commitments', 'Model 1-Yr & 3-Yr Savings Plans, RIs & CUDs with break-even ROI.'],
      ['6', 'Persist Governance', 'Track realized savings, budgets & CSV imports in an SQLite database.'],
    ];

    objectives.forEach(([num, h, b], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      addNumberedCard(s, {
        x: 0.65 + col * 6.15,
        y: 1.3 + row * 1.82,
        w: 5.88,
        h: 1.58,
        num,
        heading: h,
        body: b,
      });
    });
  }

  // =========================================================================
  // SLIDE 6: PROPOSED SOLUTION
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Proposed Solution', 6);

    const steps = [
      ['1', 'Ingest & Normalize', 'Unify multi-cloud billing & CSV feeds into FOCUS categories'],
      ['2', 'Analyze Telemetry', 'Express + FinOps Engine evaluates P95 CPU, memory & uptime'],
      ['3', 'Detect & Simulate', 'Z-score anomaly detector & 1-Yr/3-Yr commitment modeler'],
      ['4', 'Apply & Track ROI', 'One-click optimization action updates SQLite & Health Score'],
    ];

    steps.forEach(([num, h, b], i) => {
      const x = 0.65 + i * 3.08;
      addNumberedCard(s, {
        x,
        y: 1.35,
        w: 2.8,
        h: 1.95,
        num,
        heading: h,
        body: b,
      });
      if (i < 3) {
        s.addText('→', {
          x: x + 2.8,
          y: 2.05,
          w: 0.28,
          h: 0.5,
          fontFace: FONT,
          fontSize: 20,
          bold: true,
          color: C.navy,
          align: 'center',
        });
      }
    });

    const pillars = [
      ['FOCUS Normalization', 'Maps EC2, Azure VMs, Compute Engine, S3, Blob & Vertex AI into 6 standard FinOps buckets.'],
      ['Automated Recommendations', 'Generates rightsizing, idle cleanup, storage tiering & non-prod auto-stop suggestions.'],
      ['Interactive Governance', 'Provides live budget progress bars, anomaly triage, commitment sliders & CSV export.'],
    ];

    pillars.forEach(([h, b], i) => {
      const x = 0.65 + i * 4.1;
      s.addShape('roundRect', {
        x,
        y: 3.7,
        w: 3.83,
        h: 2.1,
        rectRadius: 0.1,
        fill: { color: C.iceAlt },
        line: { color: C.borderDark, width: 1.2 },
      });
      s.addText(h, {
        x: x + 0.2,
        y: 3.9,
        w: 3.43,
        h: 0.4,
        fontFace: FONT,
        fontSize: 14.5,
        bold: true,
        color: C.navy,
      });
      s.addText(b, {
        x: x + 0.2,
        y: 4.38,
        w: 3.43,
        h: 1.2,
        fontFace: FONT,
        fontSize: 12,
        color: C.ink,
      });
    });

    s.addText(
      'Everything runs in a single responsive web application with zero external cloud fees required for local demo.',
      {
        x: 0.65,
        y: 6.1,
        w: 12.03,
        h: 0.45,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.navy,
        align: 'center',
      },
    );
  }

  // =========================================================================
  // SLIDE 7: SCOPE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Scope', 7);

    // Left: What it does
    s.addShape('roundRect', {
      x: 0.65,
      y: 1.35,
      w: 5.85,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: C.greenBg },
      line: { color: C.green, width: 1.4 },
    });
    s.addText('What It Does Now', {
      x: 0.9,
      y: 1.55,
      w: 5.35,
      h: 0.45,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: C.green,
    });
    s.addText(
      [
        { text: '✓  Tracks AWS, Azure & GCP daily spend in one dashboard\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '✓  Detects rightsizing, idle assets & storage tiering savings\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '✓  Runs 14-day rolling Z-score cost anomaly detection\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '✓  Simulates 1-Yr & 3-Yr Savings Plans / RIs / CUDs\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '✓  Persists applied savings, budgets & CSV imports in SQLite', options: { fontSize: 13.5, color: C.ink } },
      ],
      { x: 0.9, y: 2.15, w: 5.35, h: 4.1, fontFace: FONT },
    );

    // Right: What it does not do now
    s.addShape('roundRect', {
      x: 6.83,
      y: 1.35,
      w: 5.85,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: C.amberBg },
      line: { color: C.amber, width: 1.4 },
    });
    s.addText('What It Does Not Do Now (Future)', {
      x: 7.08,
      y: 1.55,
      w: 5.35,
      h: 0.45,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: C.amber,
    });
    s.addText(
      [
        { text: '•  Direct write-mutation on live AWS/Azure/GCP IAM accounts\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Automated Terraform / Ansible PR execution on cloud infra\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Enterprise SSO / Role-Based Access Control (RBAC)\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Live Slack, PagerDuty & SMTP webhook dispatch\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Kubernetes pod-level OpenCost / Kubecost daemon ingestion', options: { fontSize: 13.5, color: C.ink } },
      ],
      { x: 7.08, y: 2.15, w: 5.35, h: 4.1, fontFace: FONT },
    );
  }

  // =========================================================================
  // SLIDE 8: SYSTEM ARCHITECTURE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'System Architecture', 8);

    const layers = [
      ['User (Web Browser)', 'Interactive FinOps UI — Charts, Filters & Theme Toggle', C.iceAlt],
      ['Presentation Layer', 'React 19 + TypeScript + Tailwind CSS v4 + Recharts (src/)', C.ice],
      ['Application API Layer', 'Express REST API (server/index.ts) — 12+ Endpoints & CSV Parser', C.iceAlt],
      ['FinOps Optimization Engine', 'finopsEngine.ts — FOCUS Mapper, Rightsizing, Z-Score & Simulator', C.ice],
      ['Relational Persistence', 'node:sqlite (data/finops.db) — Accounts, Costs, Resources, Budgets', C.iceAlt],
      ['Data & Export Layer', 'Multi-Cloud Seed / CSV Billing Ingestion & CSV/JSON Report Export', C.ice],
    ];

    layers.forEach(([title, desc, fill], idx) => {
      const y = 1.2 + idx * 0.86;
      s.addShape('roundRect', {
        x: 1.1,
        y,
        w: 11.13,
        h: 0.72,
        rectRadius: 0.08,
        fill: { color: fill },
        line: { color: C.navy, width: 1.2 },
      });
      s.addText(title, {
        x: 1.35,
        y: y + 0.14,
        w: 3.4,
        h: 0.44,
        fontFace: FONT,
        fontSize: 13.5,
        bold: true,
        color: C.navy,
        valign: 'middle',
      });
      s.addText(desc, {
        x: 4.85,
        y: y + 0.14,
        w: 7.1,
        h: 0.44,
        fontFace: FONT,
        fontSize: 12.5,
        color: C.ink,
        valign: 'middle',
      });
    });

    s.addText(
      'Each architectural layer has a single clear responsibility, making the system easy to test and extend.',
      {
        x: 0.65,
        y: 6.42,
        w: 12.03,
        h: 0.35,
        fontFace: FONT,
        fontSize: 12.5,
        bold: true,
        color: C.navy,
        align: 'center',
      },
    );
  }

  // =========================================================================
  // SLIDE 9: MODULES OF THE SYSTEM
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Modules of the System', 9);

    const modules = [
      ['1', 'Dashboard UI (src/App.tsx)', 'Multi-cloud overview, KPIs, daily stacked trends & category breakdowns'],
      ['2', 'REST API (server/index.ts)', 'Routes for /dashboard, /resources, /recommendations, /budgets & /ingest'],
      ['3', 'SQLite Store (server/db.ts)', 'Creates 6 relational tables and seeds 60-day multi-cloud telemetry'],
      ['4', 'FinOps Engine (finopsEngine.ts)', 'FOCUS category normalizer, rightsizing rules & 14-day Z-score detector'],
      ['5', 'Commitment Simulator', 'Interactive 1-Yr/3-Yr Savings Plans, RIs & CUDs calculator'],
      ['6', 'Governance & CSV Module', 'Budget guardrails, anomaly triage, CSV ingestion & report export'],
    ];

    modules.forEach(([num, h, b], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      addNumberedCard(s, {
        x: 0.65 + col * 6.15,
        y: 1.3 + row * 1.82,
        w: 5.88,
        h: 1.58,
        num,
        heading: h,
        body: b,
      });
    });
  }

  // =========================================================================
  // SLIDE 10: HOW IT WORKS
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'How It Works', 10);

    const flow = [
      ['1', 'Connect / Ingest', 'Load seeded multi-cloud accounts or upload custom billing CSV'],
      ['2', 'Normalize Costs', 'Map AWS, Azure & GCP services into unified FOCUS categories'],
      ['3', 'Inspect Dashboard', 'Filter spend by provider, environment (prod/staging/dev) & window'],
      ['4', 'Review Suggestions', 'Engine flags idle disks, oversized VMs & cold storage tiers'],
      ['5', 'Simulate & Apply', 'Test 1-Yr/3-Yr commitments and apply recommendations in 1 click'],
      ['6', 'Monitor & Export', 'Triage Z-score spikes, track budgets & download CSV/JSON reports'],
    ];

    flow.forEach(([num, h, b], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      addNumberedCard(s, {
        x: 0.65 + col * 4.1,
        y: 1.38 + row * 2.55,
        w: 3.83,
        h: 2.15,
        num,
        heading: h,
        body: b,
      });
    });
  }

  // =========================================================================
  // SLIDE 11: USE CASE DIAGRAM (Matching reference PPT style)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Use Case Diagram', 11);

    // System Boundary
    s.addShape('rect', {
      x: 3.25,
      y: 1.2,
      w: 6.83,
      h: 5.15,
      fill: { color: C.white },
      line: { color: C.navy, width: 2.2 },
    });
    s.addText('Multi-Cloud Cost Optimization Dashboard', {
      x: 3.35,
      y: 1.28,
      w: 6.63,
      h: 0.4,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.navy,
      align: 'center',
    });

    // Stick figures
    addStickFigure(s, 1.45, 2.85, 'Cloud Engineer');
    addStickFigure(s, 11.88, 3.65, 'FinOps Admin');

    const useCases = [
      'View Multi-Cloud Spend & KPIs',
      'Inspect Resource Utilization',
      'Apply Rightsizing & Cleanup',
      'Simulate Savings Plans & RIs',
      'Ingest Billing CSV & Export',
      'Manage Budgets & Anomalies',
    ];

    useCases.forEach((uc, idx) => {
      const oy = 1.82 + idx * 0.72;
      s.addShape('ellipse', {
        x: 4.15,
        y: oy,
        w: 5.03,
        h: 0.54,
        fill: { color: C.ice },
        line: { color: C.navy, width: 1.5 },
      });
      s.addText(uc, {
        x: 4.25,
        y: oy,
        w: 4.83,
        h: 0.54,
        fontFace: FONT,
        fontSize: 12.5,
        bold: true,
        color: C.ink,
        align: 'center',
        valign: 'middle',
      });

      // Lines from Cloud Engineer (left) to first 5 use cases
      if (idx < 5) {
        s.addShape('line', {
          x: 1.9,
          y: 3.35,
          w: 2.25,
          h: oy + 0.27 - 3.35,
          line: { color: C.muted, width: 1.3 },
        });
      }
      // Lines from FinOps Admin (right) to last 3 use cases
      if (idx >= 3) {
        s.addShape('line', {
          x: 9.18,
          y: oy + 0.27,
          w: 2.22,
          h: 4.15 - (oy + 0.27),
          line: { color: C.muted, width: 1.3 },
        });
      }
    });

    s.addText(
      'The Cloud Engineer monitors spend and applies rightsizing; the FinOps Admin governs commitments and budgets.',
      {
        x: 0.65,
        y: 6.48,
        w: 12.03,
        h: 0.35,
        fontFace: FONT,
        fontSize: 12,
        bold: true,
        color: C.navy,
        align: 'center',
      },
    );
  }

  // =========================================================================
  // SLIDE 12: DFD LEVEL 0
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'DFD Level 0', 12);

    // Left Entity: Cloud Engineer
    s.addShape('rect', {
      x: 0.9,
      y: 2.35,
      w: 2.4,
      h: 0.9,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('Cloud Engineer', {
      x: 0.9,
      y: 2.35,
      w: 2.4,
      h: 0.9,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: C.navy,
      align: 'center',
      valign: 'middle',
    });

    // Center Process Circle
    s.addShape('ellipse', {
      x: 4.95,
      y: 1.65,
      w: 3.4,
      h: 2.35,
      fill: { color: C.ice },
      line: { color: C.navy, width: 2.2 },
    });
    s.addText('0\nMulti-Cloud Cost\nOptimization\nDashboard', {
      x: 5.1,
      y: 1.75,
      w: 3.1,
      h: 2.15,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: C.navy,
      align: 'center',
      valign: 'middle',
    });

    // Right Entity: FinOps Manager / Cloud Feeds
    s.addShape('rect', {
      x: 10.0,
      y: 2.35,
      w: 2.45,
      h: 0.9,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('FinOps Admin &\nCloud Billing Feeds', {
      x: 10.0,
      y: 2.35,
      w: 2.45,
      h: 0.9,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: C.navy,
      align: 'center',
      valign: 'middle',
    });

    // Arrows
    s.addShape('line', {
      x: 3.3,
      y: 2.55,
      w: 1.65,
      h: 0,
      line: { color: C.ink, width: 1.6, endArrowType: 'triangle' },
    });
    s.addText('Filters / Apply / CSV', {
      x: 3.3,
      y: 2.18,
      w: 1.65,
      h: 0.3,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink,
      align: 'center',
    });

    s.addShape('line', {
      x: 4.95,
      y: 3.05,
      w: -1.65,
      h: 0,
      line: { color: C.ink, width: 1.6, endArrowType: 'triangle' },
    });
    s.addText('KPIs & Reports', {
      x: 3.3,
      y: 3.12,
      w: 1.65,
      h: 0.3,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink,
      align: 'center',
    });

    s.addShape('line', {
      x: 10.0,
      y: 2.55,
      w: -1.65,
      h: 0,
      line: { color: C.ink, width: 1.6, endArrowType: 'triangle' },
    });
    s.addText('CUR / Billing Usage', {
      x: 8.35,
      y: 2.18,
      w: 1.65,
      h: 0.3,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink,
      align: 'center',
    });

    s.addShape('line', {
      x: 8.35,
      y: 3.05,
      w: 1.65,
      h: 0,
      line: { color: C.ink, width: 1.6, endArrowType: 'triangle' },
    });
    s.addText('Anomalies & Budgets', {
      x: 8.35,
      y: 3.12,
      w: 1.65,
      h: 0.3,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink,
      align: 'center',
    });

    // Bottom 3 summary cards (Input / Output / Stored)
    const summary = [
      ['Input', 'AWS / Azure / GCP telemetry, CSV billing rows & budget rules'],
      ['Output', 'Multi-cloud spend charts, rightsizing actions & CSV/JSON reports'],
      ['Stored', 'Normalized costs, recommendations, anomaly alerts & budgets in SQLite'],
    ];
    summary.forEach(([h, b], idx) => {
      const x = 0.75 + idx * 4.05;
      s.addShape('roundRect', {
        x,
        y: 4.55,
        w: 3.73,
        h: 1.75,
        rectRadius: 0.08,
        fill: { color: C.ice },
        line: { color: C.border, width: 1.2 },
      });
      s.addText(h, {
        x: x + 0.18,
        y: 4.7,
        w: 3.37,
        h: 0.38,
        fontFace: FONT,
        fontSize: 15,
        bold: true,
        color: C.navy,
      });
      s.addText(b, {
        x: x + 0.18,
        y: 5.15,
        w: 3.37,
        h: 0.95,
        fontFace: FONT,
        fontSize: 12,
        color: C.ink,
      });
    });
  }

  // =========================================================================
  // SLIDE 13: DFD LEVEL 1 (Matching reference PPT style)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'DFD Level 1', 13);

    // External entities
    s.addShape('rect', {
      x: 0.55,
      y: 4.3,
      w: 1.85,
      h: 0.85,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('Cloud Engineer', {
      x: 0.55,
      y: 4.3,
      w: 1.85,
      h: 0.85,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: C.ink,
      align: 'center',
      valign: 'middle',
    });

    s.addShape('rect', {
      x: 10.9,
      y: 2.5,
      w: 1.9,
      h: 0.85,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('FinOps Admin', {
      x: 10.9,
      y: 2.5,
      w: 1.9,
      h: 0.85,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: C.ink,
      align: 'center',
      valign: 'middle',
    });

    // Processes (Circles)
    const procs = [
      { x: 2.5, y: 1.35, label: '1.0\nIngest &\nNormalize' },
      { x: 5.35, y: 1.35, label: '2.0\nAnalyze\nTelemetry' },
      { x: 8.2, y: 1.35, label: '3.0\nSimulate\nCommitments' },
      { x: 5.35, y: 3.35, label: '4.0\nDetect\nAnomalies' },
      { x: 8.2, y: 3.35, label: '5.0\nPersist &\nExport' },
    ];

    procs.forEach((p) => {
      s.addShape('ellipse', {
        x: p.x,
        y: p.y,
        w: 1.75,
        h: 1.5,
        fill: { color: C.ice },
        line: { color: C.navy, width: 2 },
      });
      s.addText(p.label, {
        x: p.x + 0.1,
        y: p.y + 0.1,
        w: 1.55,
        h: 1.3,
        fontFace: FONT,
        fontSize: 11.5,
        bold: true,
        color: C.ink,
        align: 'center',
        valign: 'middle',
      });
    });

    // Data stores D1, D2
    s.addShape('rect', {
      x: 4.3,
      y: 5.55,
      w: 3.45,
      h: 0.72,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('D1  daily_costs & resources', {
      x: 4.3,
      y: 5.55,
      w: 3.45,
      h: 0.72,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.ink,
      align: 'center',
      valign: 'middle',
    });

    s.addShape('rect', {
      x: 8.45,
      y: 5.55,
      w: 3.95,
      h: 0.72,
      fill: { color: C.white },
      line: { color: C.navy, width: 2 },
    });
    s.addText('D2  recommendations & anomalies', {
      x: 8.45,
      y: 5.55,
      w: 3.95,
      h: 0.72,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.ink,
      align: 'center',
      valign: 'middle',
    });

    // Connectors
    const arrows: Array<[number, number, number, number]> = [
      [1.45, 4.3, 1.55, -1.5], // User -> 1.0
      [4.25, 2.1, 1.1, 0], // 1.0 -> 2.0
      [7.1, 2.1, 1.1, 0], // 2.0 -> 3.0
      [6.22, 2.85, 0, 0.5], // 2.0 -> 4.0
      [9.07, 2.85, 0, 0.5], // 3.0 -> 5.0
      [7.1, 4.1, 1.1, 0], // 4.0 -> 5.0
      [10.9, 2.95, -0.95, 0.9], // Admin -> 5.0
      [8.2, 4.45, -5.8, 0.3], // 5.0 -> User
      [6.22, 4.85, 0, 0.7], // 4.0 -> D1
      [9.35, 4.85, 0.7, 0.7], // 5.0 -> D2
    ];
    arrows.forEach(([x, y, w, h]) => {
      s.addShape('line', {
        x,
        y,
        w,
        h,
        line: { color: C.muted, width: 1.5, endArrowType: 'triangle' },
      });
    });

    s.addText('D1 stores normalized multi-cloud billing & telemetry; D2 stores optimization actions & anomalies.', {
      x: 0.65,
      y: 6.46,
      w: 12.03,
      h: 0.34,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.navy,
      align: 'center',
    });
  }

  // =========================================================================
  // SLIDE 14: ER DIAGRAM (Matching reference PPT style)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'ER Diagram', 14);

    const drawEntity = (
      x: number,
      y: number,
      w: number,
      h: number,
      title: string,
      fields: string[],
    ) => {
      s.addShape('rect', {
        x,
        y,
        w,
        h,
        fill: { color: C.white },
        line: { color: C.navy, width: 1.8 },
      });
      s.addShape('rect', {
        x,
        y,
        w,
        h: 0.48,
        fill: { color: C.navy },
        line: { color: C.navy, width: 0 },
      });
      s.addText(title, {
        x,
        y,
        w,
        h: 0.48,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.white,
        align: 'center',
        valign: 'middle',
      });
      s.addText(fields.join('\n'), {
        x: x + 0.16,
        y: y + 0.56,
        w: w - 0.32,
        h: h - 0.64,
        fontFace: FONT,
        fontSize: 11.5,
        color: C.ink,
        valign: 'top',
      });
    };

    // Top: ANOMALIES
    drawEntity(5.0, 1.2, 3.33, 1.75, 'ANOMALIES', [
      'PK  id',
      'FK  accountId',
      'provider, category, date',
      'expectedCost, actualCost, zScore',
    ]);

    // Left: ACCOUNTS
    drawEntity(0.85, 3.55, 3.0, 2.35, 'ACCOUNTS', [
      'PK  id',
      'provider (AWS/Azure/GCP)',
      'accountName',
      'regionPrimary',
      'taggingCompliance',
      'commitmentCoverage',
    ]);

    // Center: RESOURCES
    drawEntity(5.0, 3.5, 3.33, 2.75, 'RESOURCES', [
      'PK  id',
      'FK  accountId',
      'provider, category, sku',
      'environment, team, state',
      'cpuAvgPct, cpuP95Pct',
      'memP95Pct, monthlyCostUsd',
    ]);

    // Right: RECOMMENDATIONS
    drawEntity(9.45, 3.55, 3.05, 2.35, 'RECOMMENDATIONS', [
      'PK  id',
      'FK  resourceId',
      'type, currentSku',
      'recommendedSku',
      'monthlySavings, annualSavings',
      'status (pending/applied)',
    ]);

    // Relation lines
    s.addShape('line', { x: 6.66, y: 2.95, w: 0, h: 0.55, line: { color: C.ink, width: 1.5 } });
    s.addText('1 : N', { x: 6.8, y: 3.05, w: 0.7, h: 0.3, fontFace: FONT, fontSize: 11, color: C.ink });

    s.addShape('line', { x: 3.85, y: 4.75, w: 1.15, h: 0, line: { color: C.ink, width: 1.5 } });
    s.addText('1 : N', { x: 4.1, y: 4.42, w: 0.7, h: 0.3, fontFace: FONT, fontSize: 11, color: C.ink });

    s.addShape('line', { x: 8.33, y: 4.75, w: 1.12, h: 0, line: { color: C.ink, width: 1.5 } });
    s.addText('1 : N', { x: 8.58, y: 4.42, w: 0.7, h: 0.3, fontFace: FONT, fontSize: 11, color: C.ink });

    s.addText('1 : N means one cloud account or resource is linked to many telemetry, anomaly, and optimization records.', {
      x: 0.65,
      y: 6.45,
      w: 12.03,
      h: 0.35,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.navy,
      align: 'center',
    });
  }

  // =========================================================================
  // SLIDE 15: TECHNOLOGIES USED
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Technologies Used', 15);

    const techGroups = [
      ['Frontend', ['React 19 & TypeScript', 'Tailwind CSS v4', 'Recharts & Lucide Icons']],
      ['Backend', ['Node.js v24 & Express 4', 'TypeScript (tsx runtime)', 'REST API & CSV Parser']],
      ['Database', ['node:sqlite (DatabaseSync)', 'data/finops.db (WAL mode)', '6 Normalized FinOps Tables']],
      ['Other Tools', ['Vite 6 Bundler', 'VS Code IDE', 'Node Test Runner (node:test)']],
    ];

    techGroups.forEach(([title, items], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.7 + col * 6.15;
      const y = 1.35 + row * 2.42;

      s.addShape('roundRect', {
        x,
        y,
        w: 5.83,
        h: 2.12,
        rectRadius: 0.1,
        fill: { color: C.ice },
        line: { color: C.border, width: 1.2 },
      });

      s.addShape('rect', {
        x,
        y,
        w: 5.83,
        h: 0.5,
        fill: { color: C.navy },
        line: { color: C.navy, width: 0 },
      });
      s.addText(title as string, {
        x: x + 0.2,
        y,
        w: 5.4,
        h: 0.5,
        fontFace: FONT,
        fontSize: 15,
        bold: true,
        color: C.white,
        valign: 'middle',
      });

      s.addText(
        (items as string[]).map((it) => `•  ${it}`).join('\n'),
        {
          x: x + 0.25,
          y: y + 0.65,
          w: 5.3,
          h: 1.3,
          fontFace: FONT,
          fontSize: 13.5,
          color: C.ink,
        },
      );
    });

    s.addText('All frameworks, libraries, and database engines used are free and open source.', {
      x: 0.65,
      y: 6.32,
      w: 12.03,
      h: 0.4,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: C.navy,
      align: 'center',
    });
  }

  // =========================================================================
  // SLIDE 16: DATABASE AND FINOPS ENGINE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Database and FinOps Engine', 16);

    s.addShape('roundRect', {
      x: 0.7,
      y: 1.35,
      w: 5.75,
      h: 2.75,
      rectRadius: 0.1,
      fill: { color: C.ice },
      line: { color: C.navy, width: 1.4 },
    });
    s.addText('daily_costs & resources (finops.db)', {
      x: 0.95,
      y: 1.55,
      w: 5.25,
      h: 0.45,
      fontFace: FONT,
      fontSize: 16,
      bold: true,
      color: C.navy,
    });
    s.addText(
      'Stores 60 days of multi-cloud billing records normalized into FOCUS categories, plus resource telemetry (CPU P95, Memory P95, SKU, uptime, and tagging state).',
      {
        x: 0.95,
        y: 2.15,
        w: 5.25,
        h: 1.7,
        fontFace: FONT,
        fontSize: 13.5,
        color: C.ink,
      },
    );

    s.addShape('roundRect', {
      x: 6.88,
      y: 1.35,
      w: 5.75,
      h: 2.75,
      rectRadius: 0.1,
      fill: { color: C.ice },
      line: { color: C.navy, width: 1.4 },
    });
    s.addText('recommendations & anomalies', {
      x: 7.13,
      y: 1.55,
      w: 5.25,
      h: 0.45,
      fontFace: FONT,
      fontSize: 16,
      bold: true,
      color: C.navy,
    });
    s.addText(
      'Persists every rightsizing, idle cleanup, and storage tiering action along with rolling 14-day Z-score anomaly alerts and team monthly budget caps.',
      {
        x: 7.13,
        y: 2.15,
        w: 5.25,
        h: 1.7,
        fontFace: FONT,
        fontSize: 13.5,
        color: C.ink,
      },
    );

    // Status lifecycle card
    s.addShape('roundRect', {
      x: 0.7,
      y: 4.45,
      w: 11.93,
      h: 2.15,
      rectRadius: 0.1,
      fill: { color: C.iceAlt },
      line: { color: C.line, width: 1.2 },
    });
    s.addText('Lifecycle of a Cost Optimization Recommendation', {
      x: 0.95,
      y: 4.62,
      w: 11.4,
      h: 0.4,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.navy,
      align: 'center',
    });

    const badges: Array<[string, string, string, number]> = [
      ['PENDING', C.amberBg, C.amber, 2.2],
      ['APPLIED (Realized)', C.greenBg, C.green, 5.45],
      ['DISMISSED / REOPEN', C.ice, C.navy, 8.85],
    ];
    badges.forEach(([txt, bg, fg, x]) => {
      s.addShape('roundRect', {
        x,
        y: 5.2,
        w: 2.5,
        h: 0.62,
        rectRadius: 0.08,
        fill: { color: bg },
        line: { color: fg, width: 1.5 },
      });
      s.addText(txt, {
        x,
        y: 5.2,
        w: 2.5,
        h: 0.62,
        fontFace: FONT,
        fontSize: 12.5,
        bold: true,
        color: fg,
        align: 'center',
        valign: 'middle',
      });
    });

    s.addText('→', { x: 4.82, y: 5.25, w: 0.5, h: 0.5, fontFace: FONT, fontSize: 22, bold: true, color: C.navy, align: 'center' });
    s.addText('→', { x: 8.15, y: 5.25, w: 0.5, h: 0.5, fontFace: FONT, fontSize: 22, bold: true, color: C.navy, align: 'center' });

    s.addText('Applying a recommendation immediately shifts savings from Pending to Realized and updates the FinOps Health Score.', {
      x: 0.95,
      y: 6.02,
      w: 11.4,
      h: 0.35,
      fontFace: FONT,
      fontSize: 12,
      color: C.muted,
      align: 'center',
    });
  }

  // =========================================================================
  // SLIDE 17: WORKING SCREEN 1 — OVERVIEW DASHBOARD
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Working Screen 1: Multi-Cloud Overview Dashboard', 17);

    if (fs.existsSync(OVERVIEW_IMG)) {
      s.addShape('rect', {
        x: 0.6,
        y: 1.2,
        w: 8.5,
        h: 5.31,
        fill: { color: C.white },
        line: { color: C.navy, width: 1.5 },
      });
      s.addImage({
        path: OVERVIEW_IMG,
        x: 0.64,
        y: 1.24,
        w: 8.42,
        h: 5.23,
      });
    }

    const callouts = [
      ['1', 'KPI Summary Strip', 'Displays 30d spend ($89,824), run-rate, identified savings ($7,515/mo), realized savings & Health Score.'],
      ['2', 'Stacked Spend Trend', 'Visualizes daily spend across AWS (41.7%), Azure (29.9%), and GCP (28.4%) with interactive filters.'],
      ['3', 'FOCUS & Top Drivers', 'Normalizes top billing services (Amazon EC2, Azure VMs, Vertex AI) into canonical categories.'],
    ];

    callouts.forEach(([num, h, b], i) => {
      addNumberedCard(s, {
        x: 9.3,
        y: 1.25 + i * 1.8,
        w: 3.45,
        h: 1.62,
        num,
        heading: h,
        body: b,
      });
    });
  }

  // =========================================================================
  // SLIDE 18: WORKING SCREEN 2 — OPTIMIZATION ENGINE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Working Screen 2: Cost Optimization Engine', 18);

    if (fs.existsSync(OPTIMIZATIONS_IMG)) {
      s.addShape('rect', {
        x: 0.6,
        y: 1.2,
        w: 8.5,
        h: 5.31,
        fill: { color: C.white },
        line: { color: C.navy, width: 1.5 },
      });
      s.addImage({
        path: OPTIMIZATIONS_IMG,
        x: 0.64,
        y: 1.24,
        w: 8.42,
        h: 5.23,
      });
    }

    const callouts = [
      ['1', 'Filter by Cloud & Type', 'Filter across AWS/Azure/GCP, status (Pending/Applied/Dismissed) & optimization rule.'],
      ['2', 'Telemetry Rationale', 'Shows 30-day CPU/Memory P95 metrics and exact SKU migration path.'],
      ['3', 'One-Click Apply', 'Persists optimization state in SQLite and updates monthly & annual ROI.'],
      ['4', 'Re-Analyze & Export', 'Re-runs FinOps analyzer on demand or downloads full CSV/JSON report.'],
    ];

    callouts.forEach(([num, h, b], i) => {
      addNumberedCard(s, {
        x: 9.3,
        y: 1.2 + i * 1.36,
        w: 3.45,
        h: 1.22,
        num,
        heading: h,
        body: b,
      });
    });
  }

  // =========================================================================
  // SLIDE 19: OPTIMIZATION & ANOMALY DETECTION
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Cost Optimization & Anomaly Detection', 19);

    const steps = [
      ['1', 'Collect Telemetry', 'Gather daily cost & P95 CPU/Memory'],
      ['2', 'Compute Baseline', '14-day rolling mean & std dev'],
      ['3', 'Score Z-Statistic', 'z = (actual - mean) / stdDev'],
      ['4', 'Trigger Alert', 'Flag spikes when z >= 2.25 & +$140'],
    ];

    steps.forEach(([num, h, b], i) => {
      const x = 0.65 + i * 3.08;
      addNumberedCard(s, {
        x,
        y: 1.35,
        w: 2.8,
        h: 1.85,
        num,
        heading: h,
        body: b,
      });
      if (i < 3) {
        s.addText('→', {
          x: x + 2.8,
          y: 2.0,
          w: 0.28,
          h: 0.5,
          fontFace: FONT,
          fontSize: 20,
          bold: true,
          color: C.navy,
          align: 'center',
        });
      }
    });

    s.addText(
      'Z-Score compares daily service spend against its 14-day rolling average to catch sudden cloud cost spikes automatically.',
      {
        x: 0.65,
        y: 3.45,
        w: 12.03,
        h: 0.45,
        fontFace: FONT,
        fontSize: 13.5,
        bold: true,
        color: C.ink,
        align: 'center',
      },
    );

    // Normal vs Anomaly cards
    s.addShape('roundRect', {
      x: 1.15,
      y: 4.15,
      w: 5.15,
      h: 2.15,
      rectRadius: 0.1,
      fill: { color: C.greenBg },
      line: { color: C.green, width: 1.5 },
    });
    s.addText('Within Baseline (z < 2.25)', {
      x: 1.4,
      y: 4.35,
      w: 4.65,
      h: 0.45,
      fontFace: FONT,
      fontSize: 17,
      bold: true,
      color: C.green,
    });
    s.addText(
      'Normal weekday/weekend traffic variance. FinOps Health Score remains unaffected and spend tracks within budget guardrails.',
      {
        x: 1.4,
        y: 4.9,
        w: 4.65,
        h: 1.1,
        fontFace: FONT,
        fontSize: 13,
        color: C.ink,
      },
    );

    s.addShape('roundRect', {
      x: 7.03,
      y: 4.15,
      w: 5.15,
      h: 2.15,
      rectRadius: 0.1,
      fill: { color: C.roseBg },
      line: { color: C.rose, width: 1.5 },
    });
    s.addText('Cost Anomaly Spike (z >= 2.25)', {
      x: 7.28,
      y: 4.35,
      w: 4.65,
      h: 0.45,
      fontFace: FONT,
      fontSize: 17,
      bold: true,
      color: C.rose,
    });
    s.addText(
      'Triggers Warning or Critical alert (e.g., runaway Vertex AI GPU job or cross-AZ NAT egress spike) with root-cause summary.',
      {
        x: 7.28,
        y: 4.9,
        w: 4.65,
        h: 1.1,
        fontFace: FONT,
        fontSize: 13,
        color: C.ink,
      },
    );
  }

  // =========================================================================
  // SLIDE 20: TESTING
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Testing', 20);

    const tests = [
      '✓  FOCUS service category normalization maps AWS, Azure & GCP services accurately',
      '✓  Rightsizing & idle-termination engine flags oversized VMs and unattached disks',
      '✓  14-day rolling Z-score detector identifies injected cost spikes with severity tags',
      '✓  Commitment simulator accurately computes 1-Yr/3-Yr Savings Plans, RIs & CUDs',
      '✓  REST API integration tests verify dashboard, budgets, CSV ingest & SQLite updates',
      '✓  TypeScript type-check & Vite production bundle compile cleanly (6/6 tests pass)',
    ];

    tests.forEach((line, idx) => {
      const y = 1.32 + idx * 0.85;
      s.addShape('roundRect', {
        x: 0.9,
        y,
        w: 11.53,
        h: 0.68,
        rectRadius: 0.08,
        fill: { color: C.greenBg },
        line: { color: C.green, width: 1.1 },
      });
      s.addText(line, {
        x: 1.15,
        y,
        w: 11.0,
        h: 0.68,
        fontFace: FONT,
        fontSize: 14,
        bold: true,
        color: C.ink,
        valign: 'middle',
      });
    });
  }

  // =========================================================================
  // SLIDE 21: ADVANTAGES — MANUAL WAY VS OUR SYSTEM
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Advantages: Manual Way vs Our System', 21);

    const rows: PptxGenJS.TableRow[] = [
      [
        { text: 'Parameter', options: { bold: true, fill: { color: C.navy }, color: C.white } },
        { text: 'Manual Cloud Monitoring', options: { bold: true, fill: { color: C.navy }, color: C.white } },
        { text: 'Our System (CloudPulse FinOps)', options: { bold: true, fill: { color: C.navy }, color: C.white } },
      ],
      ['Console Visibility', '3 separate portals (AWS, Azure, GCP)', 'Single unified multi-cloud dashboard'],
      ['Waste Detection', 'Manual spreadsheet checks take days', 'Automated rightsizing & idle cleanup in seconds'],
      ['Anomaly Alerts', 'Discovered on month-end invoice', 'Real-time 14-day Z-score spike alerts'],
      ['Commitment ROI', 'Complex manual pricing tables', 'Interactive 1-Yr / 3-Yr simulator slider'],
      ['Budget Tracking', 'Static reports, no live threshold bars', 'Live monthly caps & threshold warnings'],
      ['Data Persistence', 'Ad-hoc CSV exports lost over time', 'Persistent SQLite audit & savings history'],
    ];

    s.addTable(rows, {
      x: 0.85,
      y: 1.38,
      w: 11.63,
      rowH: 0.72,
      fontFace: FONT,
      fontSize: 13.5,
      color: C.ink,
      border: { type: 'solid', color: C.border, pt: 1 },
      fill: { color: C.iceAlt },
      valign: 'middle',
      colW: [2.7, 4.46, 4.47],
    });
  }

  // =========================================================================
  // SLIDE 22: LIMITATIONS AND FUTURE SCOPE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Limitations and Future Scope', 22);

    // Limitations
    s.addShape('roundRect', {
      x: 0.65,
      y: 1.35,
      w: 5.85,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: C.iceAlt },
      line: { color: C.amber, width: 1.4 },
    });
    s.addText('Limitations', {
      x: 0.9,
      y: 1.55,
      w: 5.35,
      h: 0.45,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: C.amber,
    });
    s.addText(
      [
        { text: '•  Uses simulated telemetry & CSV imports instead of live IAM billing credentials\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Recommendations are tracked in SQLite without direct cloud API termination\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Single-tenant workspace without organizational SSO or RBAC roles\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  SQLite storage is ideal for small-to-medium datasets', options: { fontSize: 13.5, color: C.ink } },
      ],
      { x: 0.9, y: 2.18, w: 5.35, h: 4.0, fontFace: FONT },
    );

    // Future Scope
    s.addShape('roundRect', {
      x: 6.83,
      y: 1.35,
      w: 5.85,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: C.ice },
      line: { color: C.navy, width: 1.4 },
    });
    s.addText('Future Scope', {
      x: 7.08,
      y: 1.55,
      w: 5.35,
      h: 0.45,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: C.navy,
    });
    s.addText(
      [
        { text: '•  Live AWS CUR, Azure Cost Export & GCP BigQuery OAuth connectors\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Automated Terraform & Ansible PR generation for rightsizing fixes\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  ML-based 90-day Prophet/LSTM spend forecasting & Slack alerts\n\n', options: { fontSize: 13.5, color: C.ink } },
        { text: '•  Kubernetes pod-level FinOps attribution & PostgreSQL clustering', options: { fontSize: 13.5, color: C.ink } },
      ],
      { x: 7.08, y: 2.18, w: 5.35, h: 4.0, fontFace: FONT },
    );
  }

  // =========================================================================
  // SLIDE 23: CONCLUSION
  // =========================================================================
  {
    const s = pptx.addSlide();
    addHeaderAndFooter(s, 'Conclusion', 23);

    const points = [
      ['1', 'Unified Multi-Cloud Visibility', 'Brings AWS, Azure, and GCP billing together under FOCUS-aligned categories.'],
      ['2', 'Automated Waste Reduction', 'Identifies rightsizing, idle cleanup, and storage tiering opportunities in seconds.'],
      ['3', 'Proactive Governance', '14-day Z-score anomaly detection and monthly budgets prevent surprise overruns.'],
      ['4', 'Modular & Extensible', 'Clean React + Express + SQLite architecture ready for live cloud SDK integration.'],
    ];

    points.forEach(([num, h, b], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      addNumberedCard(s, {
        x: 0.65 + col * 6.15,
        y: 1.35 + row * 2.1,
        w: 5.88,
        h: 1.8,
        num,
        heading: h,
        body: b,
      });
    });

    s.addShape('roundRect', {
      x: 0.65,
      y: 5.75,
      w: 12.03,
      h: 0.85,
      rectRadius: 0.08,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });
    s.addText(
      'CloudPulse FinOps empowers engineering teams to cut cloud waste by 15–30% with data-driven decisions.',
      {
        x: 0.85,
        y: 5.75,
        w: 11.63,
        h: 0.85,
        fontFace: FONT,
        fontSize: 15,
        bold: true,
        color: C.white,
        align: 'center',
        valign: 'middle',
      },
    );
  }

  // =========================================================================
  // SLIDE 24: THANK YOU!
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bg };

    s.addShape('rect', {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.22,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });

    s.addShape('roundRect', {
      x: 1.5,
      y: 1.35,
      w: 10.33,
      h: 2.75,
      rectRadius: 0.14,
      fill: { color: C.ice },
      line: { color: C.border, width: 1.5 },
    });

    s.addText('Thank You!', {
      x: 1.7,
      y: 1.65,
      w: 9.93,
      h: 1.0,
      fontFace: FONT,
      fontSize: 44,
      bold: true,
      color: C.navy,
      align: 'center',
    });

    s.addText('Any Questions?', {
      x: 1.7,
      y: 2.75,
      w: 9.93,
      h: 0.65,
      fontFace: FONT,
      fontSize: 22,
      color: C.blue,
      align: 'center',
    });

    // Bottom details matching reference PPT
    s.addShape('line', {
      x: 1.5,
      y: 4.85,
      w: 10.33,
      h: 0,
      line: { color: C.line, width: 1.2 },
    });

    s.addText(
      'Prakash Maravi (0115CS231071)  |  Kapil Baghel (0115CS231053)\nNikki Kumari (0115CS231064)  |  Piyush Rahangdale (0115CS231070)',
      {
        x: 1.5,
        y: 5.05,
        w: 10.33,
        h: 0.75,
        fontFace: FONT,
        fontSize: 13.5,
        bold: true,
        color: C.ink,
        align: 'center',
      },
    );

    s.addText(
      'Guided by: Ms. Kavita Varma\nNRI Institute of Information Science & Technology, Bhopal',
      {
        x: 1.5,
        y: 5.9,
        w: 10.33,
        h: 0.7,
        fontFace: FONT,
        fontSize: 13,
        color: C.navy,
        align: 'center',
      },
    );
  }

  await pptx.writeFile({ fileName: OUT_PATH });
  console.log(`Generated PPTX: ${OUT_PATH}`);
}

buildPresentation().catch((err) => {
  console.error(err);
  process.exit(1);
});
