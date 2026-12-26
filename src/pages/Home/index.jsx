/*
OctaSmile 首页 - 浅色科技风（粒子背景 + Hero + 核心特性 + 模型支持 + CTA）
布局与文案来自已确认的原型：首页改版原型/home-prototype-v4-octasmile.html
*/

import React, { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { StatusContext } from '../../context/Status';
import NoticeModal from '../../components/layout/NoticeModal';
import { API_ENDPOINTS } from '../../constants/common.constant';
import { copy, showSuccess, showError } from '../../helpers';
import './OctaSmileHome.css';

/* =====================================================================
   科技感粒子背景（手写 Canvas，改自现网 BrightTechCanvas，浅色底降透明度）
   ===================================================================== */
const BrightTechCanvas = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    const startTime = performance.now();
    const pointer = { x: -9999, y: -9999, tx: 0, ty: 0 };

    let seed = 20261221;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    let nodes = [];
    let traces = [];
    let pulses = [];

    const buildScene = () => {
      seed = 20261221;
      const cell = Math.max(46, Math.min(68, Math.round(width / 24)));
      const cols = Math.ceil(width / cell) + 1;
      const rows = Math.ceil(height / cell) + 1;

      traces = [];
      pulses = [];
      const traceCount = Math.max(14, Math.min(26, Math.floor((width * height) / 52000)));
      const colors = ['#0D9488', '#0284C7', '#0891B2', '#D97706'];

      for (let i = 0; i < traceCount; i++) {
        let gx = Math.floor(rand() * cols);
        let gy = Math.floor(rand() * rows);
        const segs = 3 + Math.floor(rand() * 5);
        const pts = [{ x: gx * cell, y: gy * cell }];
        let dir = rand() > 0.5 ? 0 : 1;

        for (let s = 0; s < segs; s++) {
          const step = (1 + Math.floor(rand() * 4)) * (rand() > 0.5 ? 1 : -1);
          if (dir === 0) {
            gx = Math.max(0, Math.min(cols - 1, gx + step));
          } else {
            gy = Math.max(0, Math.min(rows - 1, gy + step));
          }
          pts.push({ x: gx * cell, y: gy * cell });
          dir = 1 - dir;
        }

        let totalLen = 0;
        const lengths = [];
        for (let k = 1; k < pts.length; k++) {
          const len = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
          lengths.push(len);
          totalLen += len;
        }
        if (totalLen < cell) continue;

        const color = colors[i % colors.length];
        traces.push({ pts, lengths, totalLen, color });
        pulses.push({
          traceIdx: traces.length - 1,
          offset: rand() * totalLen,
          speed: 52 + rand() * 82,
          tail: 44 + rand() * 56,
          color,
        });
      }

      const nodeCount = Math.max(20, Math.min(42, Math.floor((width * height) / 34000)));
      nodes = [];
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: rand() * width,
          y: rand() * height,
          vx: (rand() - 0.5) * 0.22,
          vy: (rand() - 0.5) * 0.22,
          size: rand() > 0.78 ? 3.2 : 2.2,
          accent: i % 9 === 0 ? '#D97706' : i % 3 === 0 ? '#0284C7' : '#0D9488',
        });
      }
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      height = Math.max(420, Math.floor(rect?.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildScene();
    };

    const pointAlongTrace = (trace, dist) => {
      let rem = ((dist % trace.totalLen) + trace.totalLen) % trace.totalLen;
      for (let i = 0; i < trace.lengths.length; i++) {
        const segLen = trace.lengths[i];
        if (rem <= segLen || i === trace.lengths.length - 1) {
          const t = segLen > 0 ? rem / segLen : 0;
          const a = trace.pts[i];
          const b = trace.pts[i + 1];
          return {
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
          };
        }
        rem -= segLen;
      }
      return trace.pts[0];
    };

    const drawFrame = (now) => {
      const elapsed = (now - startTime) / 1000;

      /* 透明背景：只画点/线，让 CSS 渐变透出来 */
      ctx.clearRect(0, 0, width, height);

      const px = pointer.tx * 10;
      const py = pointer.ty * 7;

      const cell = Math.max(46, Math.min(68, Math.round(width / 24)));
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.05)';
      ctx.beginPath();
      for (let x = ((px % cell) + cell) % cell; x < width; x += cell) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = ((py % cell) + cell) % cell; y < height; y += cell) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(13, 148, 136, 0.28)';
      ctx.beginPath();
      const step3 = cell * 3;
      const ox = ((px % step3) + step3) % step3;
      const oy = ((py % step3) + step3) % step3;
      for (let x = ox; x < width; x += step3) {
        for (let y = oy; y < height; y += step3) {
          ctx.moveTo(x - 4, y + 0.5);
          ctx.lineTo(x + 5, y + 0.5);
          ctx.moveTo(x + 0.5, y - 4);
          ctx.lineTo(x + 0.5, y + 5);
        }
      }
      ctx.stroke();

      const horizonY = height * 0.64;
      const vanishX = width * 0.5 + px * 2.2;
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.13)';
      ctx.beginPath();
      const rays = 18;
      for (let i = -rays; i <= rays; i++) {
        const bx = vanishX + i * (width / 10);
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bx, height + 40);
      }
      const depthLines = 10;
      for (let j = 1; j <= depthLines; j++) {
        const phase = ((j / depthLines) + (reducedMotion ? 0 : (elapsed * 0.075) % (1 / depthLines))) % 1;
        const y = horizonY + Math.pow(phase, 2.2) * (height - horizonY);
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const hGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
      hGrad.addColorStop(0, 'rgba(13, 148, 136, 0)');
      hGrad.addColorStop(0.5, 'rgba(13, 148, 136, 0.34)');
      hGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.strokeStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 0.5);
      ctx.lineTo(width, horizonY + 0.5);
      ctx.stroke();

      for (let i = 0; i < traces.length; i++) {
        const tr = traces[i];
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tr.pts[0].x + px * 0.5, tr.pts[0].y + py * 0.5);
        for (let k = 1; k < tr.pts.length; k++) {
          ctx.lineTo(tr.pts[k].x + px * 0.5, tr.pts[k].y + py * 0.5);
        }
        ctx.stroke();

        const first = tr.pts[0];
        const last = tr.pts[tr.pts.length - 1];
        ctx.fillStyle = 'rgba(13, 148, 136, 0.3)';
        ctx.fillRect(first.x + px * 0.5 - 2, first.y + py * 0.5 - 2, 4, 4);
        ctx.fillRect(last.x + px * 0.5 - 2, last.y + py * 0.5 - 2, 4, 4);
      }

      for (let i = 0; i < pulses.length; i++) {
        const pl = pulses[i];
        const tr = traces[pl.traceIdx];
        if (!tr) continue;
        const headDist = pl.offset + (reducedMotion ? 0 : elapsed * pl.speed);
        for (let s = 0; s < 10; s++) {
          const d0 = headDist - (s / 10) * pl.tail;
          const d1 = headDist - ((s + 1) / 10) * pl.tail;
          const q0 = pointAlongTrace(tr, d0);
          const q1 = pointAlongTrace(tr, d1);
          if (Math.hypot(q0.x - q1.x, q0.y - q1.y) > pl.tail) continue;
          ctx.strokeStyle = pl.color;
          ctx.globalAlpha = (1 - s / 10) * 0.5;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(q0.x + px * 0.5, q0.y + py * 0.5);
          ctx.lineTo(q1.x + px * 0.5, q1.y + py * 0.5);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const hp = pointAlongTrace(tr, headDist);
        ctx.fillStyle = pl.color;
        ctx.fillRect(hp.x + px * 0.5 - 2, hp.y + py * 0.5 - 2, 4, 4);
      }

      const linkDist = Math.min(165, Math.max(115, width * 0.11));
      for (let i = 0; i < nodes.length; i++) {
        const nd = nodes[i];
        if (!reducedMotion) {
          nd.x += nd.vx;
          nd.y += nd.vy;
          if (nd.x < 0 || nd.x > width) nd.vx *= -1;
          if (nd.y < 0 || nd.y > height) nd.vy *= -1;
        }
        for (let m = i + 1; m < nodes.length; m++) {
          const md = nodes[m];
          const dd = Math.hypot(nd.x - md.x, nd.y - md.y);
          if (dd < linkDist) {
            ctx.strokeStyle = `rgba(13, 148, 136, ${(1 - dd / linkDist) * 0.2})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nd.x, nd.y);
            ctx.lineTo(md.x, md.y);
            ctx.stroke();
          }
        }
        const pd = Math.hypot(nd.x - pointer.x, nd.y - pointer.y);
        if (pd < 180) {
          ctx.strokeStyle = `rgba(2, 132, 199, ${(1 - pd / 180) * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nd.x, nd.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
        ctx.fillStyle = nd.accent;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(nd.x, nd.y - nd.size);
        ctx.lineTo(nd.x + nd.size, nd.y);
        ctx.lineTo(nd.x, nd.y + nd.size);
        ctx.lineTo(nd.x - nd.size, nd.y);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        const scanY = ((elapsed * 38) % (height + 160)) - 80;
        const sg = ctx.createLinearGradient(0, scanY - 36, 0, scanY + 2);
        sg.addColorStop(0, 'rgba(2, 132, 199, 0)');
        sg.addColorStop(1, 'rgba(2, 132, 199, 0.05)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, scanY - 36, width, 38);
      }

      ctx.restore();
      if (!reducedMotion) rafId = window.requestAnimationFrame(drawFrame);
    };

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.tx = width > 0 ? (pointer.x / width - 0.5) * 2 : 0;
      pointer.ty = height > 0 ? (pointer.y / height - 0.5) * 2 : 0;
    };
    const onMouseLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.tx = 0;
      pointer.ty = 0;
    };

    resize();
    rafId = window.requestAnimationFrame(drawFrame);
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="osCanvas" aria-hidden="true" />;
};

/* =====================================================================
   静态内容
   ===================================================================== */
const FEATURES = [
  {
    ico: '⚡',
    titleKey: '统一接入',
    descKey: 'OpenAI / Claude / Gemini 等 100+ 模型，统一接口格式，一次集成全部',
  },
  {
    ico: '🔀',
    titleKey: '智能路由',
    descKey: '自动负载均衡、故障转移、优先级调度，确保最高可用性',
  },
  {
    ico: '🛡',
    titleKey: '安全可控',
    descKey: 'Token 权限管理、用量限额、IP 黑白名单、请求审计，全方位安全管控',
  },
  {
    ico: '📈',
    titleKey: '实时监控',
    descKey: '可视化仪表盘、调用统计、费用分析、异常告警，实时掌握使用状态',
  },
];

const MODELS = [
  'OpenAI', 'Claude', 'Gemini', 'DeepSeek', 'Qwen',
  'Grok', 'Zhipu', 'Moonshot', 'Volcengine', 'Cohere',
  'Suno', 'MiniMax', 'Midjourney', 'Hunyuan', 'AzureAI',
];

const Home = () => {
  const [statusState] = useContext(StatusContext);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [epIdx, setEpIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const status = statusState?.status || {};
  const displayName = status.system_name || 'OctaSmile';
  const docsLink = status.docs_link || 'https://docs.octasmile.com';
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setEpIdx((i) => (i + 1) % API_ENDPOINTS.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const handleCopy = async () => {
    const text = `${origin}/v1`;
    const now = Date.now();

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      showSuccess(t('已复制接口地址'));
      window.setTimeout(() => setCopied(false), 1600);
    } catch (e) {
      const ok = await copy(text);
      if (ok) {
        setCopied(true);
        showSuccess(t('已复制接口地址'));
        window.setTimeout(() => setCopied(false), 1600);
      } else {
        showError(t('复制失败，请手动选择复制'));
      }
    }
  };

  const handleStart = () => {
    if (localStorage.getItem('user')) {
      navigate('/console');
    } else {
      window.dispatchEvent(
        new CustomEvent('open-auth-modal', {
          detail: { tab: 'login', redirectAfterLogin: '/console' },
        }),
      );
    }
  };

  const handleRegister = () => {
    window.dispatchEvent(
      new CustomEvent('open-auth-modal', {
        detail: { tab: 'register', redirectAfterLogin: '/console' },
      }),
    );
  };

  const handleDocs = () => {
    if (docsLink) {
      window.open(docsLink, '_blank');
    }
  };

  return (
    <div className="osHome">
      <NoticeModal />

      {/* ---------------- HERO ---------------- */}
      <section className="osHero">
        <div className="osHeroBg" />
        <BrightTechCanvas />

        <div className="osHeroInner">
          <span className="osChip">
            <span className="osDot" />
            {t('AI 模型聚合网关')}
          </span>

          <h1 className="osHeroTitle">
            <span>{t('一个地址，接入').replace(/[，,]$/,'')}</span><span className="osGrad">{t('所有大模型')}</span>
          </h1>

          <p className="osHeroSub">
            {t('多模型统一接入，只需将基址替换为：')}<b>{origin}</b>
          </p>

          <div className="osUrlBox">
            <span className="osUrl">
              {origin}
              <span className="osPrefix">/v1</span>
            </span>
            <span className="osEp">{API_ENDPOINTS[epIdx]}</span>
            <button type="button" className="osCopyBtn" onClick={handleCopy}>
              {copied ? t('✅ 已复制') : t('📋 复制')}
            </button>
          </div>

          <div className="osCtaRow">
            <button type="button" className="osBtn osBtnLg osBtnPrimary" onClick={handleStart}>
              {t('立即开始')} →
            </button>
            <button type="button" className="osBtn osBtnLg osBtnGhost" onClick={handleDocs}>
              {t('查看文档')}
            </button>
          </div>

          <div className="osStats">
            <div className="osStat">
              <div className="osNum">100<span className="osSuf">+</span></div>
              <div className="osLab">{t('支持的模型')}</div>
            </div>
            <div className="osStat">
              <div className="osNum">30<span className="osSuf">+</span></div>
              <div className="osLab">{t('API 端点')}</div>
            </div>
            <div className="osStat">
              <div className="osNum">99.9<span className="osSuf">%</span></div>
              <div className="osLab">{t('可用率')}</div>
            </div>
            <div className="osStat">
              <div className="osNum">50<span className="osSuf">ms</span></div>
              <div className="osLab">{t('平均响应')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- FEATURES ---------------- */}
      <section className="osBlock osTint">
        <div className="osBlockHead">
          <span className="osKicker">{t('核心特性')}</span>
          <h2 className="osSecTitle">
            {t('为什么选择')} <span style={{ color: 'var(--os-sky-deep)' }}>{displayName}</span>
          </h2>
          <p className="osSecDesc">{t('企业级 AI 模型网关，为开发者和企业提供统一的模型接入方案')}</p>
        </div>

        <div className="osFeatGrid">
          {FEATURES.map((f) => (
            <div className="osFeat" key={f.title}>
              <div className="osIco">{f.ico}</div>
              <h3>{t(f.titleKey)}</h3>
              <p>{t(f.descKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- MODELS ---------------- */}
      <section className="osBlock">
        <div className="osBlockHead">
          <span className="osKicker">{t('模型支持')}</span>
          <h2 className="osSecTitle">{t('支持众多大模型供应商')}</h2>
          <p className="osSecDesc">{t('持续接入新模型，满足各种场景需求')}</p>
        </div>

        <div className="osModels">
          {MODELS.map((m) => (
            <div className="osModel" key={m}>
              {m}
            </div>
          ))}
        </div>

        <p className="osModelsMore">30+ {t('供应商持续接入中...')}</p>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="osCtaFinal">
        <h2>{t('准备好开始了吗？')}</h2>
        <p>{t('几分钟内完成配置，立即体验统一的 AI 模型接入服务')}</p>
        <div className="osCtaRow">
          <button type="button" className="osBtn osBtnLg osBtnWhite" onClick={handleRegister}>
            {t('免费开始')} →
          </button>
          <button
            type="button"
            className="osBtn osBtnLg osBtnWhiteOs"
            onClick={handleDocs}
          >
            {t('了解更多')}
          </button>
        </div>
      </section>

      <footer className="osFooter">
        <div>© 2025-2026 {displayName} — {t('统一的 AI 模型聚合与分发网关')}</div>
        <div style={{ marginTop: 6 }}>
          {t('本项目基于开源项目 New API 修改')} —{' '}
          <a
            href="https://github.com/QuantumNous/new-api"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'inherit', textDecoration: 'underline' }}
          >
            https://github.com/QuantumNous/new-api
          </a>
        </div>
        <div style={{ marginTop: 4 }}>Frontend design and development by New API contributors.</div>
      </footer>
    </div>
  );
};

export default Home;
