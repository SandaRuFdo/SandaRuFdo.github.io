(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Obsidian Dark / Swiss Bone Light Theme Toggle + WebGL2 Sync
     ------------------------------------------------------------------------ */
  var htmlEl = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  var themeLabel = document.getElementById('themeLabel');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var heroFxController = null;

  function applyTheme(mode) {
    htmlEl.setAttribute('data-theme', mode);
    if (themeLabel) {
      themeLabel.textContent = mode === 'bone' ? 'Obsidian mode' : 'Bone mode';
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', mode === 'bone' ? '#F2F2EE' : '#0D0E0F');
    }
    if (heroFxController && heroFxController.setTheme) {
      heroFxController.setTheme(mode);
    }
    try {
      localStorage.setItem('sf_theme', mode);
    } catch (_) {
      /* ignore storage restrictions */
    }
  }

  var savedTheme = 'obsidian';
  try {
    var stored = localStorage.getItem('sf_theme');
    if (stored === 'bone' || stored === 'obsidian') savedTheme = stored;
  } catch (_) {
    /* ignore */
  }
  applyTheme(savedTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = htmlEl.getAttribute('data-theme') === 'bone' ? 'obsidian' : 'bone';
      applyTheme(next);
    });
  }

  /* ------------------------------------------------------------------------
     2. Boot Garjana Visual Fusion FX (Dipole Hero, Chroma Cards, Wordmark, Clock)
     ------------------------------------------------------------------------ */
  if (window.__isdFX) {
    heroFxController = window.__isdFX.mountDipoleHero(
      document.getElementById('heroFieldCanvas'),
      document.getElementById('top'),
      document.getElementById('heroFieldToggle'),
      document.getElementById('heroFieldPulse')
    );
    window.__isdFX.mountChromaRipples(document.getElementById('main-content'));
    window.__isdFX.mountScrollWordmark(document.getElementById('scrollWordmark'));
    window.__isdFX.mountColomboClock(document.getElementById('colomboClock'));
  }

  /* ------------------------------------------------------------------------
     3. Accessible Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menuToggle');
  var mobileDrawer = document.getElementById('mobileDrawer');

  function setMenuOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.textContent = open ? 'Close' : 'Menu';
    mobileDrawer.setAttribute('data-open', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', function () {
      setMenuOpen(mobileDrawer.getAttribute('data-open') !== 'true');
    });

    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Hero Interactive Telemetry Ledger (SecOps & EDR / Cloud & IAM / AppSec & AI)
     ------------------------------------------------------------------------ */
  var ledgerData = {
    secops: {
      header: 'SECOPS & EDR // 24/7 TELEMETRY',
      status: '-35% MTTR',
      std: 'MITRE ATT&CK · KQL · TheHive',
      delivery: 'ISO 27001 · SOC 2',
      rows: [
        { id: 'EDR-01', desc: 'CrowdStrike Falcon containment across 5,000+ endpoints', state: 'CONTAINED', kind: 'pass' },
        { id: 'SIEM-04', desc: 'Wazuh, Elastic Stack, and TheHive correlation pipelines', state: '-50% TRIAGE', kind: 'pass' },
        { id: 'MAIL-09', desc: 'Mimecast DMARC and impersonation defense rules', state: '-60% BEC', kind: 'pass' },
        { id: 'NDR-12', desc: 'Darktrace anomaly detection across 300+ segments', state: 'MONITORED', kind: 'fp' }
      ]
    },
    cloud: {
      header: 'CLOUD & ZERO TRUST // POSTURE',
      status: '+40% HYGIENE',
      std: 'AWS · Azure · GCP · Zscaler',
      delivery: '95%+ Patch SLA',
      rows: [
        { id: 'CLD-01', desc: 'Python + Qualys API sensor CID audit on AWS, Azure, GCP', state: 'VERIFIED', kind: 'pass' },
        { id: 'ZTA-05', desc: 'Zscaler ZIA/ZPA access policy for 500+ hybrid staff', state: 'ENFORCED', kind: 'pass' },
        { id: 'WAF-08', desc: 'Imperva WAF rulesets blocking OWASP and zero-day traffic', state: 'LOCKED', kind: 'pass' },
        { id: 'PAM-11', desc: 'CyberArk PAM and Keeper privileged vault governance', state: 'HARDENED', kind: 'fp' }
      ]
    },
    appsec: {
      header: 'APPSEC & AI SECURITY // VALIDATION',
      status: '>90% SLA FIX',
      std: 'OWASP · PTES · Cymulate BAS',
      delivery: 'C|EH v12 Certified',
      rows: [
        { id: 'PT-01', desc: 'Manual web pentests via Burp Suite Pro (25+ high findings)', state: 'CLOSED', kind: 'pass' },
        { id: 'BAS-06', desc: 'Cymulate breach simulations across 15+ ATT&CK paths', state: 'VALIDATED', kind: 'pass' },
        { id: 'RAG-10', desc: 'Secora AI governance RAG with Entra ID SSO and RBAC', state: 'ISOLATED', kind: 'pass' },
        { id: 'CFG-14', desc: 'Nessus and MBSS OS baseline hardening across fleet', state: '-30% DRIFT', kind: 'fp' }
      ]
    }
  };

  var ledgerHeader = document.getElementById('ledgerHeader');
  var ledgerStatus = document.getElementById('ledgerStatus');
  var ledgerRows = document.getElementById('ledgerRows');
  var ledgerStd = document.getElementById('ledgerStd');
  var ledgerDelivery = document.getElementById('ledgerDelivery');
  var ledgerTabs = document.querySelectorAll('.ledger__tab');

  function renderLedger(key) {
    var item = ledgerData[key];
    if (!item || !ledgerRows) return;
    if (ledgerHeader) ledgerHeader.textContent = item.header;
    if (ledgerStatus) ledgerStatus.textContent = item.status;
    if (ledgerStd) ledgerStd.textContent = item.std;
    if (ledgerDelivery) ledgerDelivery.textContent = item.delivery;

    ledgerRows.textContent = '';
    ledgerRows.classList.remove('step-anim');
    void ledgerRows.offsetWidth;
    ledgerRows.classList.add('step-anim');

    item.rows.forEach(function (row) {
      var rowEl = document.createElement('div');
      rowEl.className = 'ledger__row';

      var idEl = document.createElement('span');
      idEl.className = row.kind === 'fp' ? 'ledger__id ledger__id--muted' : 'ledger__id';
      idEl.textContent = row.id;

      var descEl = document.createElement('span');
      descEl.className = 'ledger__desc';
      descEl.textContent = row.desc;

      var chipEl = document.createElement('span');
      chipEl.className = row.kind === 'fp' ? 'status-chip status-chip--fp' : 'status-chip status-chip--pass';
      chipEl.textContent = row.state;

      rowEl.appendChild(idEl);
      rowEl.appendChild(descEl);
      rowEl.appendChild(chipEl);
      ledgerRows.appendChild(rowEl);
    });
  }

  ledgerTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-ledger');
      ledgerTabs.forEach(function (t) {
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      renderLedger(key);
    });
  });

  /* ------------------------------------------------------------------------
     5. Interactive 5-Stage SOC Defense Signal Pipeline SVG
     ------------------------------------------------------------------------ */
  var defenseStages = [
    {
      label: 'STAGE 01 // SURFACE',
      text: 'Continuous inventory across 5,000+ CrowdStrike and SentinelOne endpoints, AWS, Azure, and GCP accounts, Zscaler ZIA/ZPA gateways, and external web perimeters via Qualys VMDR, CTM 360, and SecurityScorecard.',
      artifact: 'SCOPE: +40% CLOUD HYGIENE'
    },
    {
      label: 'STAGE 02 // INGEST',
      text: 'Normalized log collection from CrowdStrike ProcessRollup2, AWS CloudTrail, Entra ID sign-ins, Imperva WAF, and Mimecast gateways into Wazuh, Elastic Stack, Splunk, and FortiSIEM pipelines.',
      artifact: 'SIGNAL: 24/7 MULTI-CLOUD LOGS'
    },
    {
      label: 'STAGE 03 // CORRELATE',
      text: 'Behavioral KQL and Elastic correlation rules joining encoded endpoint execution (MITRE T1059.001) with cross-region cloud IAM role assumptions (T1078.004) to cut manual alert triage time by 50%.',
      artifact: 'IMPACT: -50% MANUAL TRIAGE'
    },
    {
      label: 'STAGE 04 // CONTAIN',
      text: 'Coordinated response playbooks executing CrowdStrike RTR host isolation, Zscaler ZPA tunnel termination, Entra ID refresh-token revocation, and TheHive / Jira postmortems mapped to ISO 27001 and SOC 2.',
      artifact: 'IMPACT: -35% INCIDENT MTTR'
    },
    {
      label: 'STAGE 05 // VERIFY',
      text: 'Controls re-tested through 15+ Cymulate Breach & Attack Simulations, manual Burp Suite Pro web pentesting (>90% findings fixed inside SLA), and Nessus MBSS baseline audits (-30% config drift).',
      artifact: 'PROOF: 95%+ PATCH SLA'
    }
  ];

  var signalNodes = document.querySelectorAll('.signal-node');
  var defenseReadout = document.getElementById('defenseReadout');
  var stageLabel = document.getElementById('stageLabel');
  var stageText = document.getElementById('stageText');
  var stageArtifact = document.getElementById('stageArtifact');

  function selectStage(idx) {
    var data = defenseStages[idx];
    if (!data) return;
    signalNodes.forEach(function (n, i) {
      n.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
    });
    if (stageLabel) stageLabel.textContent = data.label;
    if (stageText) stageText.textContent = data.text;
    if (stageArtifact) stageArtifact.textContent = data.artifact;
    if (defenseReadout) {
      defenseReadout.classList.remove('step-anim');
      void defenseReadout.offsetWidth;
      defenseReadout.classList.add('step-anim');
    }
  }

  signalNodes.forEach(function (node) {
    var idx = parseInt(node.getAttribute('data-stage'), 10);
    node.addEventListener('click', function () {
      selectStage(idx);
    });
    node.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        selectStage(idx);
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Filterable 25-Tool Production Arsenal (Real logos/ icons)
     ------------------------------------------------------------------------ */
  var arsenalTools = [
    { name: 'CrowdStrike Falcon', cat: 'edr', catLabel: 'EDR & Email', logo: 'logos/crowdstrike.svg', fit: 'cover', desc: '5,000+ endpoint administration, RTR host isolation, and custom IOA tuning (-35% MTTR).' },
    { name: 'SentinelOne', cat: 'edr', catLabel: 'EDR & Email', logo: 'logos/sentinelone.svg', fit: 'cover', desc: '500+ agent rollout, Storyline threat hunting, and automated endpoint rollback.' },
    { name: 'Mimecast', cat: 'edr', catLabel: 'EDR & Email', mono: 'MIMECAST', desc: 'DMARC and impersonation defense policies cutting phishing and BEC incidents by 60%.' },
    { name: 'Cybereason', cat: 'edr', catLabel: 'EDR & Email', logo: 'logos/cybereason.svg', fit: 'cover', desc: 'MalOp process-tree investigation and containment across enterprise hosts.' },

    { name: 'Wazuh SIEM/XDR', cat: 'siem', catLabel: 'SIEM & IR', mono: 'WAZUH', desc: 'Full production deployment, custom XML decoders, and active response pipelines.' },
    { name: 'Splunk', cat: 'siem', catLabel: 'SIEM & IR', logo: 'logos/splunk.svg', fit: 'contain', desc: 'SPL threat hunting queries, correlation searches, and executive SOC dashboards.' },
    { name: 'Elastic Stack (ELK)', cat: 'siem', catLabel: 'SIEM & IR', mono: 'ELASTIC', desc: 'Log ingestion pipelines, Kibana detection rules, and index lifecycle governance.' },
    { name: 'TheHive & Jira', cat: 'siem', catLabel: 'SIEM & IR', logo: 'logos/jira.svg', fit: 'contain', desc: 'SOC case management, observable enrichment, and incident SLA tracking (-50% triage).' },
    { name: 'Microsoft Sentinel / KQL', cat: 'siem', catLabel: 'SIEM & IR', logo: 'logos/azure.svg', fit: 'contain', desc: 'Behavioral KQL query writing for endpoint, identity, and cloud alert correlation.' },
    { name: 'McAfee ESM & FortiSIEM', cat: 'siem', catLabel: 'SIEM & IR', logo: 'logos/mcafee.svg', fit: 'cover', desc: '24/7 MSSP multi-tenant log correlation, alert triage, and compliance reporting.' },

    { name: 'AWS Security', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logo: 'logos/aws.svg', fit: 'contain', desc: 'CloudTrail, GuardDuty, EC2 hardening, and cross-cloud sensor compliance automation.' },
    { name: 'Microsoft Azure & Defender', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logo: 'logos/azure.svg', fit: 'contain', desc: 'Defender for Cloud, Entra ID SSO, and MCAS governance across 20+ client tenants.' },
    { name: 'Google Cloud (GCP)', cat: 'cloud', catLabel: 'Cloud & Zero Trust', mono: 'GCP', desc: 'Multi-cloud workload inventory and automated CrowdStrike CID compliance checks.' },
    { name: 'Zscaler ZIA / ZPA', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logo: 'logos/zscaler.svg', fit: 'cover', desc: 'Zero-trust web and private application access policies for 500+ hybrid staff.' },
    { name: 'Imperva WAF', cat: 'cloud', catLabel: 'Cloud & Zero Trust', mono: 'IMPERVA', desc: 'Web application firewall rulesets blocking OWASP Top 10 and zero-day exploit traffic.' },
    { name: 'Fortinet & Palo Alto', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logo: 'logos/paloalto.svg', fit: 'cover', desc: 'NGFW, FortiGate, Prisma, and IDS/IPS policy management at 99.5%+ control uptime.' },

    { name: 'Qualys VMDR & TotalCloud', cat: 'vuln', catLabel: 'Vuln & AppSec', logo: 'logos/qualys.svg', fit: 'cover', desc: 'Vulnerability management and Python CAR API automation (+40% hygiene, 95%+ SLA).' },
    { name: 'Nessus & Rapid7', cat: 'vuln', catLabel: 'Vuln & AppSec', logo: 'logos/rapid7.svg', fit: 'cover', desc: 'OS and network vulnerability scanning alongside MBSS baseline audits (-30% drift).' },
    { name: 'Burp Suite Pro', cat: 'vuln', catLabel: 'Vuln & AppSec', logo: 'logos/burpsuite.svg', fit: 'cover', desc: 'Manual web application and API penetration testing (25+ high-severity findings).' },
    { name: 'Cymulate BAS', cat: 'vuln', catLabel: 'Vuln & AppSec', mono: 'CYMULATE', desc: '15+ MITRE ATT&CK breach and attack simulation campaigns validating live controls.' },
    { name: 'Nmap, OWASP ZAP & Acunetix', cat: 'vuln', catLabel: 'Vuln & AppSec', logo: 'logos/owasp.svg', fit: 'cover', desc: 'Network reconnaissance, service enumeration, and automated DAST correlation.' },
    { name: 'SecurityScorecard & CTM 360', cat: 'vuln', catLabel: 'Vuln & AppSec', logo: 'logos/securityscorecard.svg', fit: 'cover', desc: 'Continuous external attack surface monitoring and third-party vendor risk tracking.' },

    { name: 'CyberArk PAM', cat: 'identity', catLabel: 'Identity & NDR', logo: 'logos/cyberark.svg', fit: 'cover', desc: 'Privileged account vaulting, session isolation, and CyberArk L1 Trustee certified.' },
    { name: 'Keeper & BeyondTrust', cat: 'identity', catLabel: 'Identity & NDR', logo: 'logos/keeper.svg', fit: 'cover', desc: 'Enterprise secrets management and endpoint privilege governance across teams.' },
    { name: 'Darktrace NDR', cat: 'identity', catLabel: 'Identity & NDR', logo: 'logos/darktrace.svg', fit: 'cover', desc: 'Behavioral network anomaly detection and insider threat visibility on 300+ segments.' }
  ];

  var arsenalGrid = document.getElementById('arsenalGrid');
  var arsenalFilterBtns = document.querySelectorAll('[data-arsenal-filter]');

  function renderArsenal(cat) {
    if (!arsenalGrid) return;
    var items = cat === 'all'
      ? arsenalTools
      : arsenalTools.filter(function (t) { return t.cat === cat; });

    arsenalGrid.textContent = '';
    arsenalGrid.classList.remove('step-anim');
    void arsenalGrid.offsetWidth;
    arsenalGrid.classList.add('step-anim');

    items.forEach(function (tool) {
      var card = document.createElement('article');
      card.className = 'arsenal-card';

      var top = document.createElement('div');
      top.className = 'arsenal-card__top';

      var logoWrap = document.createElement('div');
      logoWrap.className = 'arsenal-logo';

      if (tool.logo) {
        var img = document.createElement('img');
        img.src = tool.logo;
        img.alt = tool.name + ' logo';
        img.width = 76;
        img.height = 32;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.className = tool.fit === 'contain' ? 'arsenal-logo__img--contain' : 'arsenal-logo__img--cover';
        logoWrap.appendChild(img);
      } else {
        var mono = document.createElement('span');
        mono.className = 'arsenal-logo__mono';
        mono.textContent = tool.mono;
        logoWrap.appendChild(mono);
      }

      var catSpan = document.createElement('span');
      catSpan.className = 'arsenal-cat';
      catSpan.textContent = tool.catLabel;

      top.appendChild(logoWrap);
      top.appendChild(catSpan);

      var title = document.createElement('h3');
      title.className = 'arsenal-card__name';
      title.textContent = tool.name;

      var desc = document.createElement('p');
      desc.className = 'arsenal-card__desc';
      desc.textContent = tool.desc;

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(desc);
      arsenalGrid.appendChild(card);
    });
  }

  function setArsenalFilter(cat) {
    arsenalFilterBtns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-arsenal-filter') === cat ? 'true' : 'false');
    });
    renderArsenal(cat);
  }

  arsenalFilterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setArsenalFilter(btn.getAttribute('data-arsenal-filter'));
    });
  });

  renderArsenal('all');

  /* ------------------------------------------------------------------------
     7. Verified 16-Episode Podcast Archive Filter (Real local thumbnails/)
     ------------------------------------------------------------------------ */
  var episodes = [
    { id: '3eRaN8HDpLw', date: 'Sep 2026', show: 'Global Watch', title: 'Are We Already Under AI Control?', topic: 'ai', url: 'https://youtu.be/3eRaN8HDpLw' },
    { id: 'T8j1zuo_h9M', date: 'Sep 2026', show: 'Baiscope Zone', title: 'More Dangerous Than an Atomic Bomb: Will AI End Humanity?', topic: 'ai', url: 'https://youtu.be/T8j1zuo_h9M' },
    { id: 'DTTdSF95K1Y', date: 'Apr 2026', show: 'Sci Pod', title: 'Why Was the Central Bank Hacked?', topic: 'breaches', url: 'https://youtu.be/DTTdSF95K1Y' },
    { id: 'Or6LL26kf5s', date: 'Apr 2026', show: 'Sky Watch', title: 'Living with AI: Mythos & More', topic: 'ai', url: 'https://youtu.be/Or6LL26kf5s' },
    { id: 'XzcvlZldRXg', date: 'Mar 2026', show: 'Sci Pod', title: 'The Dark Side of AI', topic: 'ai', url: 'https://youtu.be/XzcvlZldRXg' },
    { id: 'pBscM7QyPTI', date: 'Feb 2026', show: 'Next Watch', title: 'Deep Dive into AI', topic: 'ai', url: 'https://youtu.be/pBscM7QyPTI' },
    { id: 'w6JFCvaOIj0', date: 'Dec 2025', show: 'Podcast Series', title: 'Can We Build a National Emergency Alert System?', topic: 'defense', url: 'https://youtu.be/w6JFCvaOIj0' },
    { id: 'j9RRopKn4oI', date: 'Dec 2025', show: 'Podcast Series', title: 'Do Not Get Caught by Subsidy Scammers', topic: 'breaches', url: 'https://youtu.be/j9RRopKn4oI' },
    { id: 'gM_6TbQpV40', date: 'Jul 2025', show: 'Podcast Series', title: 'Does Starlink Affect National Security?', topic: 'defense', url: 'https://youtu.be/gM_6TbQpV40' },
    { id: 'CHkeBAhdR0g', date: 'Jul 2025', show: 'Podcast Series', title: 'Online Marketplace and Supply-Chain Fraud Risks', topic: 'breaches', url: 'https://youtu.be/CHkeBAhdR0g' },
    { id: 'v2-5cYinOR8', date: 'Jun 2025', show: 'Podcast Series', title: 'Are Google and Facebook Getting Hacked Silently?', topic: 'breaches', url: 'https://youtu.be/v2-5cYinOR8' },
    { id: 'p1VLGbfpIV0', date: 'Jun 2025', show: 'Podcast Series', title: 'Inside Modern Extortion and Social Scams', topic: 'breaches', url: 'https://youtu.be/p1VLGbfpIV0' },
    { id: 'nZlRTiTIBUE', date: 'May 2025', show: 'Podcast Series', title: 'The Pensions Dept Breach: Lessons Unlearned', topic: 'breaches', url: 'https://youtu.be/nZlRTiTIBUE' },
    { id: '6oHNTAtgsGw', date: 'Jun 2024', show: 'Podcast Series', title: 'Roadmap to Becoming a White Hat Hacker', topic: 'defense', url: 'https://youtu.be/6oHNTAtgsGw' },
    { id: 'PMwItEfguvg', date: 'Jun 2024', show: 'Podcast Series', title: '4 Essential Tools to Protect Yourself Online', topic: 'defense', url: 'https://youtu.be/PMwItEfguvg' },
    { id: 'wvXOPd3NbNQ', date: 'May 2024', show: 'Podcast Series', title: 'Did You Know Humans Can Be Hacked?', topic: 'defense', url: 'https://youtu.be/wvXOPd3NbNQ' }
  ];

  var episodeList = document.getElementById('episodeList');
  var epFilterBtns = document.querySelectorAll('[data-ep-filter]');

  function renderEpisodes(filter, showAll) {
    if (!episodeList) return;
    var subset = filter === 'all'
      ? (showAll ? episodes : episodes.slice(0, 6))
      : episodes.filter(function (ep) { return ep.topic === filter; });

    episodeList.textContent = '';
    episodeList.classList.remove('step-anim');
    void episodeList.offsetWidth;
    episodeList.classList.add('step-anim');

    subset.forEach(function (ep) {
      var row = document.createElement('a');
      row.className = 'episode-row';
      row.href = ep.url;
      row.target = '_blank';
      row.rel = 'noopener noreferrer';

      var thumb = document.createElement('img');
      thumb.className = 'episode-row__thumb';
      thumb.src = 'thumbnails/' + ep.id + '.jpg';
      thumb.alt = ep.title;
      thumb.width = 112;
      thumb.height = 63;
      thumb.loading = 'lazy';
      thumb.decoding = 'async';

      var body = document.createElement('span');
      var meta = document.createElement('span');
      meta.className = 'episode-row__meta';
      meta.textContent = ep.date + ' · ' + ep.show;

      var title = document.createElement('span');
      title.className = 'episode-row__title';
      title.textContent = ep.title;

      body.appendChild(meta);
      body.appendChild(title);

      var link = document.createElement('span');
      link.className = 'episode-row__link';
      link.textContent = 'Watch episode';

      row.appendChild(thumb);
      row.appendChild(body);
      row.appendChild(link);
      episodeList.appendChild(row);
    });

    if (filter === 'all' && !showAll && episodes.length > 6) {
      var moreRow = document.createElement('button');
      moreRow.type = 'button';
      moreRow.className = 'episode-row episode-row--expand';

      var tag = document.createElement('span');
      tag.className = 'episode-row__meta';
      tag.textContent = '+10 MORE';

      var label = document.createElement('span');
      label.className = 'episode-row__title';
      label.textContent = 'Show all 16 archived episodes (2024 to 2026)';

      var action = document.createElement('span');
      action.className = 'episode-row__link';
      action.textContent = 'Expand archive';

      moreRow.appendChild(tag);
      moreRow.appendChild(label);
      moreRow.appendChild(action);
      moreRow.addEventListener('click', function () {
        renderEpisodes('all', true);
      });
      episodeList.appendChild(moreRow);
    }
  }

  epFilterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-ep-filter');
      epFilterBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      renderEpisodes(filter, false);
    });
  });

  renderEpisodes('all', false);

  /* ------------------------------------------------------------------------
     8. Global '/' Command-Palette Finder Modal
     ------------------------------------------------------------------------ */
  var finderIndex = [
    { title: 'Download Curriculum Vitae (Sandaru_Fernando_CV.pdf)', cat: 'DOCUMENT', href: '/Sandaru_Fernando_CV.pdf', external: true, keys: 'cv resume pdf download' },
    { title: 'Five-Stage SOC Defense Signal Pipeline', cat: 'DEFENSE', href: '#capabilities', keys: 'surface ingest correlate contain verify soc siem kql' },
    { title: 'Independent Cloud & Security Consultant — InfoSec Diaries', cat: 'ROLE 01', href: '#experience', keys: 'freelance consultant educator infosec diaries aws azure gcp' },
    { title: 'SecOps Analyst — CORA Group / Carlson / Kognitiv', cat: 'ROLE 02', href: '#experience', keys: 'cora carlson kognitiv crowdstrike qualys zscaler imperva mimecast' },
    { title: 'Senior Executive, Penetration Testing — Dialog Axiata PLC', cat: 'ROLE 03', href: '#experience', keys: 'dialog axiata pentest burp cymulate bas nessus mbss' },
    { title: 'Associate Engineer, Network & Security — N-Able (Pvt) Ltd', cat: 'ROLE 04', href: '#experience', keys: 'n-able wazuh elk thehive sentinelone soc l2' },
    { title: 'Deputy SOC Lead & Analyst — CryptoGen (Pvt) Ltd', cat: 'ROLE 05', href: '#experience', keys: 'cryptogen mssp darktrace azure defender mcas' },
    { title: 'Secora: AI Policy & Governance Assistant', cat: 'PROJECT 01', href: '#projects', keys: 'secora ai rag fastapi nextjs chromadb claude entra sso rbac' },
    { title: 'Cross-Cloud CrowdStrike & Qualys Hygiene Engine', cat: 'PROJECT 02', href: '#projects', keys: 'python qualys api crowdstrike cid aws azure gcp' },
    { title: 'Production Open-Source SIEM Stack (Wazuh + ELK + TheHive)', cat: 'PROJECT 03', href: '#projects', keys: 'siem wazuh elastic thehive detection rules' },
    { title: 'ML Memory Malware Classifier (Volatility Thesis)', cat: 'PROJECT 04', href: '#projects', keys: 'volatility ram memory forensics machine learning sliit' },
    { title: 'Grammarly Bug Bounty Audit & CVE-2019-6447 Lab', cat: 'PROJECT 05', href: '#projects', keys: 'hackerone grammarly burp cve 2019 6447 android kali' },
    { title: 'Verified Certifications (C|EH v12, Qualys, CyberArk, ISO 27001)', cat: 'CERTS', href: '#certifications', keys: 'ceh qualys vmdr cyberark pam iso 27001 opswat fortinet cti aff4' },
    { title: 'InfoSec Diaries Practice (infosecdiaries.vercel.app)', cat: 'ECOSYSTEM', href: 'https://infosecdiaries.vercel.app/', external: true, keys: 'infosec diaries website practice va consultation' },
    { title: 'NIBM CertHub ISC2 CC Academy Portal', cat: 'ECOSYSTEM', href: 'https://nibmcc-academy.vercel.app/', external: true, keys: 'nibm isc2 cc academy portal labs' },
    { title: 'InfoSec Diaries LinkedIn Company Page', cat: 'ECOSYSTEM', href: 'https://www.linkedin.com/company/infosecdiaries/', external: true, keys: 'linkedin company infosec diaries' },
    { title: 'Contact Sandaru Fernando (hansakasandaru99@gmail.com)', cat: 'CONTACT', href: '#contact', keys: 'email linkedin github contact hiring remote relocation uae' }
  ];

  arsenalTools.forEach(function (tool) {
    finderIndex.push({
      title: tool.name,
      cat: 'TOOL · ' + tool.catLabel.toUpperCase(),
      href: '#arsenal',
      arsenalCat: tool.cat,
      keys: tool.desc + ' ' + tool.catLabel
    });
  });

  episodes.forEach(function (ep) {
    finderIndex.push({
      title: ep.title,
      cat: 'EPISODE · ' + ep.date,
      href: ep.url,
      external: true,
      keys: ep.show + ' ' + ep.topic + ' youtube podcast'
    });
  });

  var finderModal = document.getElementById('finderModal');
  var finderInput = document.getElementById('finderInput');
  var finderList = document.getElementById('finderList');
  var finderOpenBtn = document.getElementById('finderOpenBtn');
  var finderCloseBtn = document.getElementById('finderCloseBtn');
  var activeIdx = 0;
  var currentMatches = [];

  function renderFinder(query) {
    if (!finderList) return;
    var q = (query || '').trim().toLowerCase();
    currentMatches = finderIndex.filter(function (entry) {
      if (!q) return true;
      return (entry.title + ' ' + entry.cat + ' ' + entry.keys).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);

    activeIdx = 0;
    finderList.textContent = '';

    if (!currentMatches.length) {
      var empty = document.createElement('div');
      empty.className = 'finder-item';
      empty.textContent = 'No matching roles, projects, tools, certifications, or broadcasts.';
      finderList.appendChild(empty);
      return;
    }

    currentMatches.forEach(function (entry, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = i === 0 ? 'finder-item is-selected' : 'finder-item';
      btn.setAttribute('role', 'option');

      var t = document.createElement('span');
      t.className = 'finder-item__title';
      t.textContent = entry.title;

      var c = document.createElement('span');
      c.className = 'finder-item__cat';
      c.textContent = entry.cat;

      btn.appendChild(t);
      btn.appendChild(c);
      btn.addEventListener('click', function () {
        activateFinderEntry(entry);
      });
      finderList.appendChild(btn);
    });
  }

  function highlightFinder(idx) {
    if (!finderList) return;
    var items = finderList.querySelectorAll('.finder-item');
    items.forEach(function (el, i) {
      el.classList.toggle('is-selected', i === idx);
    });
  }

  function activateFinderEntry(entry) {
    if (!entry) return;
    setFinderOpen(false);
    if (entry.external) {
      window.open(entry.href, '_blank', 'noopener,noreferrer');
    } else {
      if (entry.arsenalCat) setArsenalFilter(entry.arsenalCat);
      var target = document.querySelector(entry.href);
      if (target) target.scrollIntoView({ behavior: 'auto' });
    }
  }

  function setFinderOpen(open) {
    if (!finderModal) return;
    finderModal.setAttribute('data-open', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && finderInput) {
      finderInput.value = '';
      renderFinder('');
      finderInput.focus();
    } else if (finderOpenBtn && window.getComputedStyle(finderOpenBtn).display !== 'none') {
      finderOpenBtn.focus();
    }
  }

  if (finderOpenBtn) {
    finderOpenBtn.addEventListener('click', function () {
      setFinderOpen(true);
    });
  }

  var mobileFinderBtn = document.getElementById('mobileFinderBtn');
  if (mobileFinderBtn) {
    mobileFinderBtn.addEventListener('click', function () {
      setMenuOpen(false);
      setFinderOpen(true);
    });
  }

  if (finderCloseBtn) {
    finderCloseBtn.addEventListener('click', function () {
      setFinderOpen(false);
    });
  }

  if (finderModal) {
    finderModal.addEventListener('click', function (ev) {
      if (ev.target === finderModal) setFinderOpen(false);
    });
  }

  if (finderInput) {
    finderInput.addEventListener('input', function () {
      renderFinder(finderInput.value);
    });
    finderInput.addEventListener('keydown', function (ev) {
      if (!currentMatches.length) return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        activeIdx = (activeIdx + 1) % currentMatches.length;
        highlightFinder(activeIdx);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
        highlightFinder(activeIdx);
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        activateFinderEntry(currentMatches[activeIdx]);
      }
    });
  }

  document.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    var inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable);

    if (ev.key === '/' && !inField && finderModal && finderModal.getAttribute('data-open') !== 'true') {
      ev.preventDefault();
      setFinderOpen(true);
    } else if (ev.key === 'Escape') {
      if (finderModal && finderModal.getAttribute('data-open') === 'true') {
        setFinderOpen(false);
      } else if (mobileDrawer && mobileDrawer.getAttribute('data-open') === 'true') {
        setMenuOpen(false);
        if (menuToggle) menuToggle.focus();
      }
    }
  });

  /* ------------------------------------------------------------------------
     9. Copy Email Address Action
     ------------------------------------------------------------------------ */
  var copyEmailBtn = document.getElementById('copyEmailBtn');
  var copyEmailStatus = document.getElementById('copyEmailStatus');

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      var addr = 'hansakasandaru99@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(function () {
          if (copyEmailStatus) copyEmailStatus.textContent = 'Copied hansakasandaru99@gmail.com to clipboard.';
        }).catch(function () {
          if (copyEmailStatus) copyEmailStatus.textContent = 'Direct email: hansakasandaru99@gmail.com';
        });
      } else if (copyEmailStatus) {
        copyEmailStatus.textContent = 'Direct email: hansakasandaru99@gmail.com';
      }
    });
  }
})();
