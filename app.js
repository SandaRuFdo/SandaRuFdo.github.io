(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Accessible Mobile Navigation Drawer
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
     2. Interactive 4-Tab Oxide Engineering Proof Console
        - Resend-style smooth sliding glass pill indicator
        - Oxide live character/line-by-line typing playback + blinking caret
        - Replay & Copy actions + prefers-reduced-motion instant fallback
     ------------------------------------------------------------------------ */
  var prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  var consoleData = {
    kql: {
      filename: 'detect_lotl_token_abuse.kql',
      badge: '-50% ALERT TRIAGE',
      tag: 'MITRE T1059.001 · T1078.004',
      title: 'Behavioral Living-off-the-Land Correlation',
      desc: 'Correlates encoded PowerShell execution spawned from office or WMI parents against medium- or high-risk Entra ID sign-ins inside a 20-minute window to isolate real compromises from noisy admin tasks.',
      code: [
        '// CrowdStrike + Entra ID behavioral correlation (ATT&CK T1059.001)',
        'let EncodedExec = DeviceProcessEvents',
        '| where Timestamp > ago(2h)',
        '| where ProcessCommandLine has_any ("-enc", "FromBase64String")',
        '| where InitiatingProcessFileName in~ ("winword.exe","wmiprvse.exe")',
        '| project ProcTime=Timestamp, DeviceName, AccountUpn, CommandLine;',
        'SigninLogs',
        '| where TimeGenerated > ago(2h) and ResultType == "0"',
        '| where RiskLevelDuringSignIn in ("medium", "high")',
        '| join kind=inner EncodedExec',
        '    on $left.UserPrincipalName == $right.AccountUpn',
        '| where abs(datetime_diff("minute", ProcTime, TimeGenerated)) <= 20',
        '| project ProcTime, DeviceName, AccountUpn, IPAddress, CommandLine'
      ].join('\n'),
      specs: [
        { k: 'IMPACT', v: '-50% manual SOC alert triage time' },
        { k: 'TELEMETRY', v: 'CrowdStrike Falcon · Wazuh · Elastic · Sentinel' },
        { k: 'VALIDATION', v: 'Verified across 15+ Cymulate BAS runs' },
        { k: 'ALIGNMENT', v: 'MITRE ATT&CK · ISO 27001 · SOC 2' }
      ]
    },
    python: {
      filename: 'audit_cloud_sensor_hygiene.py',
      badge: '+40% CLOUD HYGIENE',
      tag: 'AWS · AZURE · GCP · QUALYS CAR',
      title: 'Cross-Cloud CrowdStrike & Qualys Reconciliation',
      desc: 'Audits live AWS, Microsoft Azure, and GCP workloads against expected CrowdStrike Falcon Customer IDs and triggers automated Qualys CAR API tagging for unmanaged or drifting instances.',
      code: [
        '# Reconcile CrowdStrike CID posture across AWS, Azure & GCP',
        'def audit_sensor_hygiene(cloud_hosts, falcon_cids, qualys):',
        '    drift = []',
        '    for host in cloud_hosts:',
        '        cid = falcon_cids.get(host.instance_id)',
        '        if cid != EXPECTED_TENANT_CID:',
        '            drift.append({',
        '                "cloud": host.provider,',
        '                "asset_id": host.instance_id,',
        '                "status": "CID_MISMATCH" if cid else "UNMANAGED",',
        '            })',
        '            qualys.tag_asset(host.qualys_id, "secops:remediate")',
        '    return {"checked": len(cloud_hosts), "flagged": len(drift)}'
      ].join('\n'),
      specs: [
        { k: 'IMPACT', v: '+40% multi-cloud asset hygiene across fleet' },
        { k: 'PATCH SLA', v: '95%+ critical patching SLA on VMDR & Rapid7' },
        { k: 'STACK', v: 'Python · PowerShell · Qualys CAR · Falcon API' },
        { k: 'COVERAGE', v: 'AWS, Microsoft Azure, and Google Cloud' }
      ]
    },
    http: {
      filename: 'bola_boundary_remediation.http',
      badge: '25+ HIGH VULNS · >90% SLA',
      tag: 'MANUAL APPSEC · OWASP API1:2023',
      title: 'Manual Authorization Verification & Fix Diff',
      desc: 'Sanitized HTTP replay proving cross-tenant object mutation on a billing webhook endpoint, paired with the exact tenant-scoped authorization diff shipped to close the boundary bug inside SLA.',
      code: [
        'PATCH /api/v2/accounts/10482/billing-webhook HTTP/1.1',
        'Host: portal.target-redacted.internal',
        'Authorization: Bearer <tenant_b_low_priv_jwt>',
        'Content-Type: application/json',
        '',
        '{"webhook_url": "https://verify.redacted/poc-echo"}',
        '',
        '# Response before fix -> HTTP/1.1 200 OK (cross-tenant BOLA)',
        '--- a/routes/billing.py',
        '+++ b/routes/billing.py',
        '- acct = db.get_account(account_id)',
        '+ acct = db.get_account(account_id, org_id=jwt.org_id)',
        '+ if not acct: raise HTTPException(403, "Forbidden")'
      ].join('\n'),
      specs: [
        { k: 'OUTCOME', v: '25+ high-severity findings (>90% SLA closed)' },
        { k: 'CRAFT', v: 'Manual HTTP replay, JWT role-matrix & patch diff' },
        { k: 'BASELINES', v: 'MBSS hardening (-30% configuration drift)' },
        { k: 'METHOD', v: 'PTES · MITRE ATT&CK · OWASP API1:2023' }
      ]
    },
    rag: {
      filename: 'secora_tenant_rbac_gate.py',
      badge: 'FAIL-CLOSED ISOLATION',
      tag: 'ENTRA ID SSO · CHROMADB RBAC',
      title: 'Fail-Closed Multi-Tenant RAG Policy Guardrail',
      desc: 'Enforces strict tenant and role claims from Microsoft Entra ID before hybrid Reciprocal Rank Fusion retrieval touches ChromaDB, blocking cross-tenant leakage and prompt-injection payloads.',
      code: [
        '# Fail-closed multi-tenant RAG policy gate (Secora)',
        'def query_policy_corpus(claims, prompt, store):',
        '    tenant_id = claims.get("tid")',
        '    roles = set(claims.get("roles", []))',
        '    if not tenant_id or not roles.intersection(ALLOWED_ROLES):',
        '        raise PermissionError("Fail-closed: missing tenant")',
        '    sanitized = guard_prompt_injection(prompt)',
        '    return store.hybrid_rrf_search(',
        '        query=sanitized,',
        '        where={',
        '            "tenant_id": tenant_id,',
        '            "clearance": {"$in": list(roles)},',
        '        },',
        '        k=6,',
        '    )'
      ].join('\n'),
      specs: [
        { k: 'PLATFORM', v: 'FastAPI · Next.js 15 · TypeScript · AWS EC2' },
        { k: 'MODEL', v: 'Anthropic Claude Opus SSE + ChromaDB RRF' },
        { k: 'CONTROLS', v: 'Entra ID SSO · RBAC · Audit Log · CSP/HSTS' },
        { k: 'DEFENSE', v: 'Heading-aware chunking & prompt guardrails' }
      ]
    }
  };

  var consoleWindow = document.getElementById('consoleWindow');
  var consoleTabsWrap = document.getElementById('consoleTabs');
  var consoleTabPill = document.getElementById('consoleTabPill');
  var consoleTabs = document.querySelectorAll('.console-tab');
  var consoleFilename = document.getElementById('consoleFilename');
  var consoleBadge = document.getElementById('consoleBadge');
  var consoleCode = document.getElementById('consoleCode');
  var consoleTag = document.getElementById('consoleTag');
  var consoleTitle = document.getElementById('consoleTitle');
  var consoleDesc = document.getElementById('consoleDesc');
  var consoleSpecs = document.getElementById('consoleSpecs');
  var consoleMeta = document.getElementById('consoleMeta');
  var consoleCopyBtn = document.getElementById('consoleCopyBtn');
  var consoleReplayBtn = document.getElementById('consoleReplayBtn');
  var activeConsoleKey = 'kql';
  var typingSeq = 0;
  var typingTimer = 0;
  var hasAutoPlayedConsole = false;

  function classifyCodeRow(row, txt, lineText) {
    var trimmed = lineText.trim();
    if (trimmed.indexOf('//') === 0 || trimmed.indexOf('#') === 0) {
      txt.classList.add('code-txt--comment');
    } else if (lineText.indexOf('+ ') === 0 || lineText.indexOf('+++ ') === 0) {
      row.classList.add('code-line--add');
      txt.classList.add('code-txt--add');
    } else if (lineText.indexOf('- ') === 0 || lineText.indexOf('--- ') === 0) {
      row.classList.add('code-line--del');
      txt.classList.add('code-txt--del');
    } else if (/^(GET|POST|PUT|PATCH|DELETE)\s/.test(trimmed)) {
      txt.classList.add('code-txt--http');
    } else if (/^(let|def|if|for|return|raise|\|)\b/.test(trimmed) || trimmed.indexOf('| ') === 0) {
      txt.classList.add('code-txt--kw');
    }
  }

  function createCodeRow(idx, fullLineText, initialText) {
    var row = document.createElement('span');
    row.className = 'code-line';

    var ln = document.createElement('span');
    ln.className = 'code-ln';
    ln.setAttribute('aria-hidden', 'true');
    ln.textContent = String(idx + 1).padStart(2, '0');

    var txt = document.createElement('span');
    txt.className = 'code-txt';
    classifyCodeRow(row, txt, fullLineText);

    var textNode = document.createTextNode(initialText);
    txt.appendChild(textNode);
    row.appendChild(ln);
    row.appendChild(txt);
    return { row: row, txt: txt, textNode: textNode };
  }

  function createCaret() {
    var caret = document.createElement('span');
    caret.className = 'console-caret';
    caret.setAttribute('aria-hidden', 'true');
    return caret;
  }

  function renderCodeInstant(targetEl, rawCode) {
    if (!targetEl) return;
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = 0;
    }
    typingSeq += 1;
    targetEl.textContent = '';
    var lines = rawCode.split('\n');
    var lastTxt = null;
    lines.forEach(function (lineText, idx) {
      var built = createCodeRow(idx, lineText, lineText || ' ');
      targetEl.appendChild(built.row);
      lastTxt = built.txt;
    });
    if (lastTxt) {
      lastTxt.appendChild(createCaret());
    }
    targetEl.setAttribute('data-typing', 'done');
    targetEl.setAttribute('data-typed-chars', String(rawCode.length));
  }

  function typeCodeLines(targetEl, rawCode) {
    if (!targetEl) return;
    if (prefersReducedMotion) {
      renderCodeInstant(targetEl, rawCode);
      return;
    }

    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = 0;
    }
    typingSeq += 1;
    var seq = typingSeq;

    var lines = rawCode.split('\n');
    var caret = createCaret();
    targetEl.textContent = '';
    targetEl.setAttribute('data-typing', 'active');
    targetEl.setAttribute('data-typed-chars', '0');

    var lineIdx = 0;
    var charIdx = 0;
    var totalTyped = 0;
    var activeBuilt = null;

    function mountNextLine() {
      var fullLine = lines[lineIdx] || '';
      activeBuilt = createCodeRow(lineIdx, fullLine, '');
      activeBuilt.txt.appendChild(caret);
      targetEl.appendChild(activeBuilt.row);
    }

    mountNextLine();

    function step() {
      if (seq !== typingSeq) return;
      var fullLine = lines[lineIdx] || '';

      if (fullLine.length === 0) {
        activeBuilt.textNode.nodeValue = ' ';
        totalTyped += 1;
        targetEl.setAttribute('data-typed-chars', String(totalTyped));
        lineIdx += 1;
        if (lineIdx < lines.length) {
          charIdx = 0;
          mountNextLine();
          typingTimer = setTimeout(step, 46);
        } else {
          targetEl.setAttribute('data-typing', 'done');
        }
        return;
      }

      var chunk = fullLine.length > 52 ? 3 : 2;
      charIdx = Math.min(fullLine.length, charIdx + chunk);
      activeBuilt.textNode.nodeValue = fullLine.slice(0, charIdx);
      totalTyped += Math.min(chunk, fullLine.length);
      targetEl.setAttribute('data-typed-chars', String(Math.min(rawCode.length, totalTyped)));

      if (charIdx < fullLine.length) {
        typingTimer = setTimeout(step, 16);
      } else {
        lineIdx += 1;
        if (lineIdx < lines.length) {
          charIdx = 0;
          mountNextLine();
          typingTimer = setTimeout(step, 44);
        } else {
          targetEl.setAttribute('data-typing', 'done');
          targetEl.setAttribute('data-typed-chars', String(rawCode.length));
        }
      }
    }

    typingTimer = setTimeout(step, 36);
  }

  function positionConsolePill(activeBtn, immediate) {
    if (!consoleTabPill || !consoleTabsWrap || !activeBtn) return;
    var x = activeBtn.offsetLeft;
    var y = activeBtn.offsetTop;
    var w = activeBtn.offsetWidth;
    var h = activeBtn.offsetHeight;
    if (!w || !h) return;

    if (immediate) {
      consoleTabPill.classList.add('is-instant');
    }
    consoleTabsWrap.classList.add('has-pill');
    consoleTabPill.style.setProperty('--pill-x', x + 'px');
    consoleTabPill.style.setProperty('--pill-y', y + 'px');
    consoleTabPill.style.setProperty('--pill-w', w + 'px');
    consoleTabPill.style.setProperty('--pill-h', h + 'px');
    consoleTabPill.style.setProperty('--pill-o', '1');
    if (immediate) {
      void consoleTabPill.offsetWidth;
      consoleTabPill.classList.remove('is-instant');
    }
  }

  function getActiveConsoleButton() {
    for (var i = 0; i < consoleTabs.length; i++) {
      if (consoleTabs[i].getAttribute('data-console') === activeConsoleKey) {
        return consoleTabs[i];
      }
    }
    return consoleTabs[0] || null;
  }

  function renderConsole(key, opts) {
    var item = consoleData[key];
    if (!item) return;
    var shouldAnimateTyping = Boolean(opts && opts.animateTyping);
    activeConsoleKey = key;

    if (consoleFilename) consoleFilename.textContent = item.filename;
    if (consoleBadge) consoleBadge.textContent = item.badge;
    if (shouldAnimateTyping) {
      typeCodeLines(consoleCode, item.code);
    } else {
      renderCodeInstant(consoleCode, item.code);
    }
    if (consoleTag) consoleTag.textContent = item.tag;
    if (consoleTitle) consoleTitle.textContent = item.title;
    if (consoleDesc) consoleDesc.textContent = item.desc;

    if (consoleSpecs) {
      consoleSpecs.textContent = '';
      item.specs.forEach(function (sp) {
        var row = document.createElement('div');
        row.className = 'console-dl__row';

        var dt = document.createElement('dt');
        dt.textContent = sp.k;

        var dd = document.createElement('dd');
        dd.textContent = sp.v;

        row.appendChild(dt);
        row.appendChild(dd);
        consoleSpecs.appendChild(row);
      });
    }

    if (consoleMeta) {
      consoleMeta.classList.remove('step-anim');
      void consoleMeta.offsetWidth;
      consoleMeta.classList.add('step-anim');
    }
    if (consoleCopyBtn) consoleCopyBtn.textContent = 'Copy';
  }

  function selectConsoleTab(key, opts) {
    var activeBtn = null;
    consoleTabs.forEach(function (t) {
      var isMatch = t.getAttribute('data-console') === key;
      t.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      if (isMatch) activeBtn = t;
    });
    hasAutoPlayedConsole = true;
    positionConsolePill(activeBtn, Boolean(opts && opts.immediatePill));
    renderConsole(key, { animateTyping: opts && opts.animateTyping === false ? false : true });
  }

  consoleTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      selectConsoleTab(tab.getAttribute('data-console'), { animateTyping: true });
    });
  });

  if (consoleReplayBtn) {
    consoleReplayBtn.addEventListener('click', function () {
      var item = consoleData[activeConsoleKey];
      if (!item) return;
      hasAutoPlayedConsole = true;
      typeCodeLines(consoleCode, item.code);
    });
  }

  if (consoleCopyBtn) {
    consoleCopyBtn.addEventListener('click', function () {
      var text = consoleData[activeConsoleKey] ? consoleData[activeConsoleKey].code : '';
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          consoleCopyBtn.textContent = 'Copied';
          setTimeout(function () { consoleCopyBtn.textContent = 'Copy'; }, 1800);
        }).catch(function () {
          consoleCopyBtn.textContent = 'Ready';
        });
      }
    });
  }

  renderConsole('kql', { animateTyping: false });
  positionConsolePill(getActiveConsoleButton(), true);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      positionConsolePill(getActiveConsoleButton(), true);
    });
  }

  var pillResizeRaf = 0;
  window.addEventListener('resize', function () {
    if (pillResizeRaf) return;
    pillResizeRaf = requestAnimationFrame(function () {
      pillResizeRaf = 0;
      positionConsolePill(getActiveConsoleButton(), true);
    });
  }, { passive: true });

  if (consoleWindow && !prefersReducedMotion && 'IntersectionObserver' in window) {
    var consoleIO = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting && !hasAutoPlayedConsole) {
          hasAutoPlayedConsole = true;
          consoleIO.unobserve(consoleWindow);
          positionConsolePill(getActiveConsoleButton(), true);
          var currentItem = consoleData[activeConsoleKey];
          if (currentItem) typeCodeLines(consoleCode, currentItem.code);
        }
      }
    }, { threshold: 0.2 });
    consoleIO.observe(consoleWindow);
  }

  /* ------------------------------------------------------------------------
     3. Filterable 25-Platform Production Arsenal (All real logos/ icons)
     Mounted once so [data-spotlight] listeners stay cleanly attached.
     ------------------------------------------------------------------------ */
  var arsenalTools = [
    { name: 'CrowdStrike Falcon', cat: 'edr', catLabel: 'EDR & Email', logos: [{ src: 'logos/crowdstrike.svg', fit: 'cover', alt: 'CrowdStrike' }], desc: '5,000+ endpoint administration, RTR host isolation, and custom IOA tuning (-35% MTTR).' },
    { name: 'SentinelOne', cat: 'edr', catLabel: 'EDR & Email', logos: [{ src: 'logos/sentinelone.svg', fit: 'cover', alt: 'SentinelOne' }], desc: '500+ agent rollout, Storyline threat hunting, and automated endpoint rollback.' },
    { name: 'Mimecast', cat: 'edr', catLabel: 'EDR & Email', mono: 'MIMECAST', desc: 'DMARC and impersonation defense policies cutting phishing and BEC incidents by 60%.' },
    { name: 'Cybereason', cat: 'edr', catLabel: 'EDR & Email', logos: [{ src: 'logos/cybereason.svg', fit: 'cover', alt: 'Cybereason' }], desc: 'MalOp process-tree investigation and containment across enterprise hosts.' },

    { name: 'Wazuh SIEM/XDR', cat: 'siem', catLabel: 'SIEM & IR', mono: 'WAZUH', desc: 'Full production deployment, custom XML decoders, and active response pipelines.' },
    { name: 'Splunk', cat: 'siem', catLabel: 'SIEM & IR', logos: [{ src: 'logos/splunk.svg', fit: 'contain', alt: 'Splunk' }], desc: 'SPL threat hunting queries, correlation searches, and executive SOC dashboards.' },
    { name: 'Elastic Stack (ELK)', cat: 'siem', catLabel: 'SIEM & IR', mono: 'ELASTIC', desc: 'Log ingestion pipelines, Kibana detection rules, and index lifecycle governance.' },
    { name: 'TheHive & Jira', cat: 'siem', catLabel: 'SIEM & IR', logos: [{ src: 'logos/jira.svg', fit: 'contain', alt: 'Jira' }], desc: 'SOC case management, observable enrichment, and incident SLA tracking (-50% triage).' },
    { name: 'Microsoft Sentinel / KQL', cat: 'siem', catLabel: 'SIEM & IR', logos: [{ src: 'logos/azure.svg', fit: 'contain', alt: 'Microsoft Azure Sentinel' }], desc: 'Behavioral KQL query writing for endpoint, identity, and cloud alert correlation.' },
    { name: 'McAfee ESM & FortiSIEM', cat: 'siem', catLabel: 'SIEM & IR', logos: [{ src: 'logos/mcafee.svg', fit: 'cover', alt: 'McAfee' }, { src: 'logos/fortinet.svg', fit: 'cover', alt: 'Fortinet' }], desc: '24/7 MSSP multi-tenant log correlation, alert triage, and compliance reporting.' },

    { name: 'AWS Security', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logos: [{ src: 'logos/aws.svg', fit: 'contain', alt: 'AWS' }], desc: 'CloudTrail, GuardDuty, EC2 hardening, and cross-cloud sensor compliance automation.' },
    { name: 'Microsoft Azure & Defender', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logos: [{ src: 'logos/azure.svg', fit: 'contain', alt: 'Azure' }], desc: 'Defender for Cloud, Entra ID SSO, and MCAS governance across 20+ client tenants.' },
    { name: 'Google Cloud (GCP)', cat: 'cloud', catLabel: 'Cloud & Zero Trust', mono: 'GCP', desc: 'Multi-cloud workload inventory and automated CrowdStrike CID compliance checks.' },
    { name: 'Zscaler ZIA / ZPA', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logos: [{ src: 'logos/zscaler.svg', fit: 'cover', alt: 'Zscaler' }], desc: 'Zero-trust web and private application access policies for 500+ hybrid staff.' },
    { name: 'Imperva WAF', cat: 'cloud', catLabel: 'Cloud & Zero Trust', mono: 'IMPERVA', desc: 'Web application firewall rulesets blocking OWASP Top 10 and zero-day exploit traffic.' },
    { name: 'Fortinet & Palo Alto', cat: 'cloud', catLabel: 'Cloud & Zero Trust', logos: [{ src: 'logos/paloalto.svg', fit: 'cover', alt: 'Palo Alto' }, { src: 'logos/fortinet.svg', fit: 'cover', alt: 'Fortinet' }], desc: 'NGFW, FortiGate, Prisma, and IDS/IPS policy management at 99.5%+ control uptime.' },

    { name: 'Qualys VMDR & TotalCloud', cat: 'vuln', catLabel: 'Vuln & AppSec', logos: [{ src: 'logos/qualys.svg', fit: 'cover', alt: 'Qualys' }], desc: 'Vulnerability management and Python CAR API automation (+40% hygiene, 95%+ SLA).' },
    { name: 'Nessus & Rapid7', cat: 'vuln', catLabel: 'Vuln & AppSec', logos: [{ src: 'logos/tenable.svg', fit: 'cover', alt: 'Tenable Nessus' }, { src: 'logos/rapid7.svg', fit: 'cover', alt: 'Rapid7' }], desc: 'OS and network vulnerability scanning alongside MBSS baseline audits (-30% drift).' },
    { name: 'Burp Suite Pro', cat: 'vuln', catLabel: 'Vuln & AppSec', logos: [{ src: 'logos/burpsuite.svg', fit: 'cover', alt: 'Burp Suite' }], desc: 'Manual web application and API penetration testing (25+ high-severity findings).' },
    { name: 'Cymulate BAS', cat: 'vuln', catLabel: 'Vuln & AppSec', mono: 'CYMULATE', desc: '15+ MITRE ATT&CK breach and attack simulation campaigns validating live controls.' },
    { name: 'Nmap, OWASP ZAP & Acunetix', cat: 'vuln', catLabel: 'Vuln & AppSec', logos: [{ src: 'logos/nmap.svg', fit: 'cover', alt: 'Nmap' }, { src: 'logos/owasp.svg', fit: 'cover', alt: 'OWASP' }, { src: 'logos/acunetix.svg', fit: 'cover', alt: 'Acunetix' }], desc: 'Network reconnaissance, service enumeration, and automated DAST correlation.' },
    { name: 'SecurityScorecard & CTM 360', cat: 'vuln', catLabel: 'Vuln & AppSec', logos: [{ src: 'logos/securityscorecard.svg', fit: 'cover', alt: 'SecurityScorecard' }], desc: 'Continuous external attack surface monitoring and third-party vendor risk tracking.' },

    { name: 'CyberArk PAM', cat: 'identity', catLabel: 'Identity & NDR', logos: [{ src: 'logos/cyberark.svg', fit: 'cover', alt: 'CyberArk' }], desc: 'Privileged account vaulting, session isolation, and CyberArk L1 Trustee certified.' },
    { name: 'Keeper & BeyondTrust', cat: 'identity', catLabel: 'Identity & NDR', logos: [{ src: 'logos/keeper.svg', fit: 'cover', alt: 'Keeper' }], desc: 'Enterprise secrets management and endpoint privilege governance across teams.' },
    { name: 'Darktrace NDR', cat: 'identity', catLabel: 'Identity & NDR', logos: [{ src: 'logos/darktrace.svg', fit: 'cover', alt: 'Darktrace' }], desc: 'Behavioral network anomaly detection and insider threat visibility on 300+ segments.' }
  ];

  var arsenalGrid = document.getElementById('arsenalGrid');
  var arsenalFilterBtns = document.querySelectorAll('[data-arsenal-filter]');
  var arsenalCards = [];

  function buildArsenalDom() {
    if (!arsenalGrid) return;
    arsenalGrid.textContent = '';
    arsenalCards = [];

    arsenalTools.forEach(function (tool) {
      var card = document.createElement('article');
      card.className = 'arsenal-card';
      card.setAttribute('data-spotlight', '');
      card.setAttribute('data-cat', tool.cat);

      var top = document.createElement('div');
      top.className = 'arsenal-card__top';

      var logosGroup = document.createElement('div');
      logosGroup.className = 'arsenal-logos';

      if (tool.logos && tool.logos.length) {
        tool.logos.forEach(function (lg) {
          var box = document.createElement('div');
          box.className = 'arsenal-logo';

          var img = document.createElement('img');
          img.src = lg.src;
          img.alt = lg.alt + ' logo';
          img.width = 62;
          img.height = 24;
          img.loading = 'lazy';
          img.decoding = 'async';
          img.className = lg.fit === 'contain' ? 'arsenal-logo__img--contain' : 'arsenal-logo__img--cover';
          box.appendChild(img);
          logosGroup.appendChild(box);
        });
      } else {
        var boxMono = document.createElement('div');
        boxMono.className = 'arsenal-logo';

        var mono = document.createElement('span');
        mono.className = 'arsenal-logo__mono';
        mono.textContent = tool.mono;
        boxMono.appendChild(mono);
        logosGroup.appendChild(boxMono);
      }

      var catSpan = document.createElement('span');
      catSpan.className = 'arsenal-cat';
      catSpan.textContent = tool.catLabel;

      top.appendChild(logosGroup);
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
      arsenalCards.push(card);
    });
  }

  function filterArsenal(cat) {
    if (!arsenalGrid) return;
    arsenalCards.forEach(function (card) {
      card.hidden = cat !== 'all' && card.getAttribute('data-cat') !== cat;
    });
    arsenalGrid.classList.remove('step-anim');
    void arsenalGrid.offsetWidth;
    arsenalGrid.classList.add('step-anim');
  }

  function setArsenalFilter(cat) {
    arsenalFilterBtns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-arsenal-filter') === cat ? 'true' : 'false');
    });
    filterArsenal(cat);
  }

  arsenalFilterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setArsenalFilter(btn.getAttribute('data-arsenal-filter'));
    });
  });

  buildArsenalDom();

  /* ------------------------------------------------------------------------
     4. Verified 16-Episode Broadcast Archive (Real local thumbnails/)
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
      thumb.width = 96;
      thumb.height = 54;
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
      link.textContent = 'Watch ->';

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
      action.textContent = 'Expand ->';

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
     5. Boot WebGL2 Volumetric Darkroom & Tactile Motion Engine (__studioFX)
     Mounted after arsenal DOM build so every [data-spotlight] binds once.
     ------------------------------------------------------------------------ */
  if (window.__studioFX) {
    document.documentElement.classList.add('fx-ready');
    window.__studioFX.boot({
      heroCanvas: document.getElementById('heroVolumetricCanvas'),
      heroContainer: document.getElementById('top'),
      spotlightSelector: '[data-spotlight]'
    });
  }

  /* ------------------------------------------------------------------------
     6. Global '/' Command Index Modal
     ------------------------------------------------------------------------ */
  var finderIndex = [
    { title: 'Download Curriculum Vitae (Sandaru_Fernando_CV.pdf)', cat: 'DOCUMENT', href: '/Sandaru_Fernando_CV.pdf', external: true, keys: 'cv resume pdf download' },
    { title: 'Console: KQL Behavioral Detection Query', cat: 'CONSOLE 01', href: '#console', consoleTab: 'kql', keys: 'kql detection crowdstrike siem mitre att&ck triage' },
    { title: 'Console: Python Cross-Cloud Hygiene Script', cat: 'CONSOLE 02', href: '#console', consoleTab: 'python', keys: 'python aws azure gcp qualys car cid cloud hygiene' },
    { title: 'Console: HTTP Manual AppSec BOLA Proof', cat: 'CONSOLE 03', href: '#console', consoleTab: 'http', keys: 'http bola api appsec manual authorization diff jwt' },
    { title: 'Console: Secora Fail-Closed RAG RBAC Gate', cat: 'CONSOLE 04', href: '#console', consoleTab: 'rag', keys: 'secora ai rag entra sso chromadb rbac guardrail' },
    { title: 'Independent Cloud & Security Consultant · InfoSec Diaries', cat: 'ROLE 01', href: '#experience', keys: 'freelance consultant educator infosec diaries aws azure gcp' },
    { title: 'SecOps Analyst · CORA Group / Carlson / Kognitiv', cat: 'ROLE 02', href: '#experience', keys: 'cora carlson kognitiv crowdstrike qualys zscaler imperva mimecast' },
    { title: 'Senior Executive, Penetration Testing · Dialog Axiata PLC', cat: 'ROLE 03', href: '#experience', keys: 'dialog axiata pentest burp cymulate bas nessus mbss' },
    { title: 'Associate Engineer, Network & Security · N-Able (Pvt) Ltd', cat: 'ROLE 04', href: '#experience', keys: 'n-able wazuh elk thehive sentinelone soc l2' },
    { title: 'Deputy SOC Lead & Analyst · CryptoGen (Pvt) Ltd', cat: 'ROLE 05', href: '#experience', keys: 'cryptogen mssp darktrace azure defender mcas' },
    { title: 'Secora: AI Policy & Governance Assistant', cat: 'PROJECT 01', href: '#projects', keys: 'secora ai rag fastapi nextjs chromadb claude entra sso rbac' },
    { title: 'Cross-Cloud CrowdStrike & Qualys Hygiene Engine', cat: 'PROJECT 02', href: '#projects', keys: 'python qualys api crowdstrike cid aws azure gcp' },
    { title: 'Production Open-Source SIEM Stack (Wazuh + ELK + TheHive)', cat: 'PROJECT 03', href: '#projects', keys: 'siem wazuh elastic thehive detection rules' },
    { title: 'Grammarly Bug Bounty Audit & CVE-2019-6447 Lab', cat: 'PROJECT 04', href: '#projects', keys: 'hackerone grammarly burp cve 2019 6447 android kali' },
    { title: 'ML Memory Malware Classifier (Volatility Thesis)', cat: 'PROJECT 05', href: '#projects', keys: 'volatility ram memory forensics machine learning sliit' },
    { title: 'Verified Certifications (C|EH v12, Qualys, CyberArk, ISO 27001)', cat: 'CERTS', href: '#certifications', keys: 'ceh qualys vmdr cyberark pam iso 27001 opswat fortinet cti aff4' },
    { title: 'InfoSec Diaries Practice (infosecdiaries.vercel.app)', cat: 'ECOSYSTEM', href: 'https://infosecdiaries.vercel.app/', external: true, keys: 'infosec diaries website practice va consultation' },
    { title: 'NIBM CertHub ISC2 CC Academy Portal', cat: 'ECOSYSTEM', href: 'https://nibmcc-academy.vercel.app/', external: true, keys: 'nibm isc2 cc academy portal labs' },
    { title: 'InfoSec Diaries LinkedIn Company Page', cat: 'ECOSYSTEM', href: 'https://www.linkedin.com/company/infosecdiaries/', external: true, keys: 'linkedin company infosec diaries' },
    { title: 'Direct Contact (hansakasandaru99@gmail.com)', cat: 'CONTACT', href: '#contact', keys: 'email linkedin github contact hiring remote relocation uae' }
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
      empty.textContent = 'No matching entries found.';
      finderList.appendChild(empty);
      return;
    }

    currentMatches.forEach(function (entry, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = i === 0 ? 'finder-item is-selected' : 'finder-item';
      btn.setAttribute('role', 'option');

      var t = document.createElement('span');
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
      if (entry.consoleTab) selectConsoleTab(entry.consoleTab);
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
     7. Copy Email Address Action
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
