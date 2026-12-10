import { FormEvent, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';

import chelseaBootImg from './assets/images/hero_bertsi_boot_1795281884510.jpg';
import limitedBootImg from './assets/images/limited_run_bertsi_boot_1795283541769.jpg';
import comparisonStandardImg from './assets/images/comparison_standard_fit_1795281884696.jpg';
import comparisonBertsiImg from './assets/images/comparison_bertsifit_1795281883420.jpg';
import bentoWeltImg from './assets/images/bento_goodyear_welt_1795281886112.jpg';

gsap.registerPlugin(ScrollTrigger);

type BootModelId = 'kyiv_limited' | 'chelsea';
type FinishId = 'cerulean' | 'espresso' | 'obsidian' | 'cognac';
type VolumeId = 'narrow' | 'standard' | 'relaxed';
type PledgeId = 'trial' | 'exchange' | 'resole';
type SizeLabel =
  | '40 EU / 7 US'
  | '41 EU / 8 US'
  | '42 EU / 9 US'
  | '43 EU / 10 US'
  | '44 EU / 11 US'
  | '45 EU / 12 US';

interface BootModelMeta {
  id: BootModelId;
  name: string;
  edition: string;
  isLimited: boolean;
  basePrice: number;
  retailCompare: number;
  image: string;
  alt: string;
  summary: string;
  defaultFinish: FinishId;
  availableFinishes: FinishId[];
}

interface PledgePillar {
  id: PledgeId;
  index: string;
  tabTitle: string;
  metric: string;
  metricCaption: string;
  heading: string;
  body: string;
}

interface BagItem {
  model: BootModelId;
  finish: FinishId;
  size: SizeLabel;
  volume: VolumeId;
  price: number;
  qty: number;
}

interface ConfirmedReceipt {
  orderCode: string;
  clientName: string;
  email: string;
  destination: string;
  total: number;
  pairCount: number;
}

const BOOT_MODELS: Record<BootModelId, BootModelMeta> = {
  kyiv_limited: {
    id: 'kyiv_limited',
    name: 'No. 02 Podil Cap-Toe',
    edition: 'Limited Run · 150 Numbered Pairs',
    isLimited: true,
    basePrice: 520,
    retailCompare: 1180,
    image: limitedBootImg,
    alt: 'Bertsi No. 02 Podil Cap-Toe Limited Run boot in slate-blue calfskin with warm steppe-wheat welt stitching',
    summary:
      'Dense slate-sky calfskin finished with waxed steppe-wheat linen stitch. Built to hold the line across wet granite setts and long Northern seasons.',
    defaultFinish: 'cerulean',
    availableFinishes: ['cerulean', 'obsidian'],
  },
  chelsea: {
    id: 'chelsea',
    name: 'No. 01 Lviv Chelsea',
    edition: 'Permanent Line',
    isLimited: false,
    basePrice: 445,
    retailCompare: 980,
    image: chelseaBootImg,
    alt: 'Bertsi No. 01 Lviv Chelsea boot in hand-burnished calfskin poised on pale stone',
    summary:
      'Whole-cut full-grain calfskin drawn from a single hide over three anatomical volumes—clean, weather-tight, and steady from the first hour.',
    defaultFinish: 'espresso',
    availableFinishes: ['espresso', 'obsidian', 'cognac'],
  },
};

const FINISH_META: Record<FinishId, { name: string; tannery: string }> = {
  cerulean: {
    name: 'Slate Sky',
    tannery: 'Vegetable-retanned calf · Waxed wheat welt',
  },
  espresso: {
    name: 'Roast Chestnut',
    tannery: 'Hand-burnished full-grain calfskin',
  },
  obsidian: {
    name: 'Basalt Black',
    tannery: 'Deep aniline box calfskin',
  },
  cognac: {
    name: 'Steppe Amber',
    tannery: 'Warm oak-tanned reserve calfskin',
  },
};

const SIZE_OPTIONS: SizeLabel[] = [
  '40 EU / 7 US',
  '41 EU / 8 US',
  '42 EU / 9 US',
  '43 EU / 10 US',
  '44 EU / 11 US',
  '45 EU / 12 US',
];

const VOLUME_META: Record<
  VolumeId,
  { code: string; name: string; desc: string }
> = {
  narrow: {
    code: 'Last 01-C',
    name: 'Close Instep (C)',
    desc: 'Firm midfoot hold for slender, low-volume feet',
  },
  standard: {
    code: 'Last 01-D',
    name: 'Balanced Volume (D)',
    desc: 'Locked Achilles pocket with natural forefoot room',
  },
  relaxed: {
    code: 'Last 01-E',
    name: 'Broad Forefoot (E)',
    desc: 'Locked heel paired with +4.8 mm metatarsal breadth',
  },
};

const PLEDGE_PILLARS: Record<PledgeId, PledgePillar> = {
  trial: {
    id: 'trial',
    index: '01. Fit Trial',
    tabTitle: '30-Day Fit Assessment',
    metric: '30 Days',
    metricCaption: 'Indoor & dry-courtyard wear',
    heading: 'Test heel lock and forefoot breadth at unhurried pace.',
    body: 'Wear your pair indoors and across clean courtyard stone for thirty days. If the Achilles pocket lifts or the fifth toe feels crowded by afternoon, we do not ask you to "break them in"—we recalibrate your last immediately.',
  },
  exchange: {
    id: 'exchange',
    index: '02. Bench Recalibration',
    tabTitle: 'Direct Volume Exchange',
    metric: '$0 Courier',
    metricCaption: 'Two-way insured workshop swap',
    heading: 'Step between C, D, or E volume without shipping fees.',
    body: 'Because every length is lasted in three distinct volumes on our Lviv bench, swapping from Balanced (D) to Broad Forefoot (E) or Close Instep (C) is handled directly by courier at our expense until the fit is exact.',
  },
  resole: {
    id: 'resole',
    index: '03. Workshop Ledger',
    tabTitle: 'Twenty-Winter Resoling',
    metric: '20+ Years',
    metricCaption: 'Serial-logged hornbeam last',
    heading: 'Your exact last code stays on file for future resoling.',
    body: 'Each pair is stamped and recorded against its original Carpathian hornbeam last. Years from now, return them to our cordwainers for oak-bark sole renewal reshaped over the exact volume you wear.',
  },
};

function LuxuryImage({
  src,
  alt,
  className,
  dataFinish,
  dataVolume,
}: {
  src: string;
  alt: string;
  className?: string;
  dataFinish?: string;
  dataVolume?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="luxury-img-fallback" role="img" aria-label={alt}>
        <svg
          width="44"
          height="44"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 10H26L28 24C30 28 36 30 39 32C40.5 33 41 35 41 37H9V33L12 24L14 10Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        <span>Bertsi Boots · Kyiv &amp; Lviv</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      data-finish={dataFinish}
      data-volume={dataVolume}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

export default function App() {
  const [selectedModel, setSelectedModel] =
    useState<BootModelId>('kyiv_limited');
  const [finish, setFinish] = useState<FinishId>('cerulean');
  const [size, setSize] = useState<SizeLabel>('42 EU / 9 US');
  const [volume, setVolume] = useState<VolumeId>('standard');
  const [splitPct, setSplitPct] = useState<number>(58);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);

  // Interactive Precision Fit Guarantee Pledge State
  const [activePledgeId, setActivePledgeId] = useState<PledgeId>('trial');
  const [pledgeAcknowledged, setPledgeAcknowledged] = useState<boolean>(false);

  // BertsiFit Calibrator
  const [calibratorOpen, setCalibratorOpen] = useState<boolean>(true);
  const [archProfile, setArchProfile] = useState<'low' | 'neutral' | 'high'>(
    'neutral'
  );
  const [forefootShape, setForefootShape] = useState<
    'slender' | 'balanced' | 'broad'
  >('balanced');
  const [appliedDiagnostic, setAppliedDiagnostic] = useState<boolean>(false);

  // Exclusive Access State
  const [vipName, setVipName] = useState<string>('');
  const [vipEmail, setVipEmail] = useState<string>('');
  const [vipAllocation, setVipAllocation] = useState<'limited' | 'scan'>(
    'limited'
  );
  const [vipFeedback, setVipFeedback] = useState<{
    message: string;
    success: boolean;
  } | null>(null);

  // Bag & Checkout State
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [clientName, setClientName] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [clientCity, setClientCity] = useState<string>('');
  const [checkoutError, setCheckoutError] = useState<string>('');
  const [confirmedReceipt, setConfirmedReceipt] =
    useState<ConfirmedReceipt | null>(null);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const pledgeBlockRef = useRef<HTMLDivElement | null>(null);
  const calibratorCardRef = useRef<HTMLDivElement | null>(null);
  const exclusiveBoxRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  const switchModel = (nextModel: BootModelId) => {
    setSelectedModel(nextModel);
    const meta = BOOT_MODELS[nextModel];
    if (!meta.availableFinishes.includes(finish)) {
      setFinish(meta.defaultFinish);
    }
  };

  useEffect(() => {
    if (compWrapRef.current) {
      compWrapRef.current.style.setProperty('--split-pct', `${splitPct}%`);
    }
  }, [splitPct]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 0.95,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 5.5;
      targetRotX = -ny * 4;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        curRotX += (targetRotX - curRotX) * 0.12;
        curRotY += (targetRotY - curRotY) * 0.12;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    // Subtle GSAP tactile hover & focus micro-animations on Exclusive Access & Guarantee Pledge controls
    const hoverCleanups: (() => void)[] = [];
    if (!prefersReduced) {
      const inputs = exclusiveBoxRef.current?.querySelectorAll<HTMLElement>(
        '.ea-interactive-input'
      );
      inputs?.forEach((el) => {
        const onEnter = () => {
          gsap.to(el, {
            y: -2,
            scale: 1.008,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };
        const onLeave = () => {
          if (document.activeElement === el) return;
          gsap.to(el, {
            y: 0,
            scale: 1,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };
        const onBlur = () => {
          gsap.to(el, {
            y: 0,
            scale: 1,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };

        el.addEventListener('pointerenter', onEnter);
        el.addEventListener('pointerleave', onLeave);
        el.addEventListener('focus', onEnter);
        el.addEventListener('blur', onBlur);
        hoverCleanups.push(() => {
          el.removeEventListener('pointerenter', onEnter);
          el.removeEventListener('pointerleave', onLeave);
          el.removeEventListener('focus', onEnter);
          el.removeEventListener('blur', onBlur);
        });
      });

      const tactileButtons = document.querySelectorAll<HTMLElement>(
        '.ea-interactive-btn, .pledge-pillar-btn'
      );
      tactileButtons.forEach((btn) => {
        const onEnter = () => {
          gsap.to(btn, {
            y: -2,
            scale: 1.015,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };
        const onLeave = () => {
          gsap.to(btn, {
            y: 0,
            scale: 1,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };

        btn.addEventListener('pointerenter', onEnter);
        btn.addEventListener('pointerleave', onLeave);
        hoverCleanups.push(() => {
          btn.removeEventListener('pointerenter', onEnter);
          btn.removeEventListener('pointerleave', onLeave);
        });
      });
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;
      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 18,
          opacity: 0,
          duration: 0.5,
          stagger: 0.07,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 86%',
            once: true,
          },
        });
      }
    });

    return () => {
      hoverCleanups.forEach((fn) => fn());
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleClaimPledge = () => {
    setPledgeAcknowledged(true);
    setCalibratorOpen(true);
    calibratorCardRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const recommendedVolume: VolumeId =
    forefootShape === 'broad' || archProfile === 'high'
      ? 'relaxed'
      : forefootShape === 'slender' && archProfile === 'low'
        ? 'narrow'
        : 'standard';

  const applyRecommendedProfile = () => {
    setVolume(recommendedVolume);
    setAppliedDiagnostic(true);
  };

  const activeModel = BOOT_MODELS[selectedModel];
  const activePrice = activeModel.basePrice;
  const activePledge = PLEDGE_PILLARS[activePledgeId];

  const pushBootToBag = (
    modelId: BootModelId,
    chosenFinish: FinishId,
    chosenSize: SizeLabel,
    chosenVolume: VolumeId
  ) => {
    const modelMeta = BOOT_MODELS[modelId];
    setConfirmedReceipt(null);
    setCheckoutError('');
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.model === modelId &&
          item.finish === chosenFinish &&
          item.size === chosenSize &&
          item.volume === chosenVolume
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          model: modelId,
          finish: chosenFinish,
          size: chosenSize,
          volume: chosenVolume,
          price: modelMeta.basePrice,
          qty: 1,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const addToBag = () => {
    pushBootToBag(selectedModel, finish, size, volume);
  };

  const updateBagQty = (idx: number, delta: number) => {
    setBag((prev) => {
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = clientName.trim();
    const trimmedEmail = clientEmail.trim();
    const trimmedCity = clientCity.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setCheckoutError('Please enter your full name for the workshop docket.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setCheckoutError('Please enter a valid email address.');
      return;
    }
    if (!trimmedCity || trimmedCity.length < 2) {
      setCheckoutError('Please enter your delivery city and postal code.');
      return;
    }

    setCheckoutError('');
    const orderNum = 4100 + ((trimmedName.length * 7 + totalQty * 13) % 890);
    setConfirmedReceipt({
      orderCode: `BB-${orderNum}`,
      clientName: trimmedName,
      email: trimmedEmail,
      destination: trimmedCity,
      total: totalPrice,
      pairCount: totalQty,
    });
    setBag([]);
  };

  const handleVipSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = vipName.trim();
    const trimmedEmail = vipEmail.trim();
    if (!trimmedName) {
      setVipFeedback({
        message: 'Please enter your name.',
        success: false,
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setVipFeedback({
        message: 'Please enter a valid email address.',
        success: false,
      });
      return;
    }
    const label =
      vipAllocation === 'limited'
        ? 'No. 02 Limited Run ledger'
        : 'Kyiv & Lviv 3D Last Fitting';
    setVipFeedback({
      message: `Noted, ${trimmedName}. ${trimmedEmail} is recorded on the ${label}.`,
      success: true,
    });
    setVipName('');
    setVipEmail('');
  };

  return (
    <>
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-wordmark">
            Bertsi Boots
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#collection" className="nav-link">
              Collection
            </a>
            <a href="#bertsifit" className="nav-link">
              Precision Fit
            </a>
            <a href="#proof" className="nav-link">
              Craft
            </a>
            <a href="#reserve" className="nav-link">
              Configure
            </a>
          </nav>

          <div className="header-action">
            <button
              type="button"
              className="btn btn-primary btn-sm tabular-nums"
              onClick={() => setDrawerOpen(true)}
            >
              Bag ({totalQty})
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: HERO — VERBATIM "HOLDS THE LINE" STATEMENT */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container">
            <div className="hero-grid">
              <div className="hero-copy">
                <div className="meta-line">
                  <span>Kyiv Design Studio</span>
                  <span aria-hidden="true">·</span>
                  <span>Lviv Lasting Bench</span>
                  <span aria-hidden="true">·</span>
                  <span>BertsiFit™ Architecture</span>
                </div>

                <h1 className="display-title">
                  Compromising with standard sizes, Bertsi Boots holds the line.
                </h1>

                <p className="lead-prose">
                  Where mass-market footwear asks your foot to yield to a single
                  average width, our workshop refuses. Drawn over{' '}
                  <strong>carved Carpathian hornbeam lasts</strong> in three
                  anatomical volumes, every pair locks the heel, supports the
                  arch, and leaves the toes unhurried from hour one.
                </p>

                <ul className="feature-bullets">
                  <li>
                    <strong>18 length-and-volume calibrations</strong>—zero
                    compromise between heel hold and forefoot room
                  </li>
                  <li>
                    <strong>360° Goodyear storm welt</strong> built for wet
                    granite streets and twenty winters of service
                  </li>
                  <li>
                    <strong>Backed by our Precision Fit Pledge</strong>—30-day
                    wear trial and zero-cost Lviv bench volume exchange
                  </li>
                </ul>

                <div className="hero-actions">
                  <a href="#bertsifit" className="btn btn-primary">
                    Experience the Difference
                  </a>
                  <a href="#pledge" className="text-cta-link">
                    Read Our Fit Pledge →
                  </a>
                </div>
              </div>

              <div className="hero-stage" ref={heroStageRef}>
                <div className="boot-tilt-wrap" ref={tiltWrapRef}>
                  <LuxuryImage
                    src={activeModel.image}
                    alt={activeModel.alt}
                    className="boot-hero-img boot-finish-img"
                    dataFinish={finish}
                  />
                </div>

                <div className="hero-stage-footer">
                  <div
                    className="hero-model-toggle"
                    role="tablist"
                    aria-label="Select silhouette preview"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedModel === 'kyiv_limited'}
                      className={`model-pill-btn${selectedModel === 'kyiv_limited' ? ' is-active' : ''}`}
                      onClick={() => switchModel('kyiv_limited')}
                    >
                      No. 02 · Podil Limited Run
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedModel === 'chelsea'}
                      className={`model-pill-btn${selectedModel === 'chelsea' ? ' is-active' : ''}`}
                      onClick={() => switchModel('chelsea')}
                    >
                      No. 01 · Lviv Chelsea
                    </button>
                  </div>

                  <span className="meta-line tabular-nums">
                    <span>${activePrice}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeModel.isLimited ? 'Limited Run' : 'In Stock'}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="hero-kpi-strip">
              <div className="kpi-cell">
                <span className="kpi-num">14,800</span>
                <span className="kpi-desc">
                  3D foot scans behind our last library
                </span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-num">-41%</span>
                <span className="kpi-desc">
                  Forefoot pressure over eight-hour walks
                </span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-num">150</span>
                <span className="kpi-desc">
                  Numbered pairs in the Podil Limited Run
                </span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-num">98.4%</span>
                <span className="kpi-desc">
                  First-pair fit kept without exchange
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: TWO-BOOT COLLECTION */}
        <section id="collection" className="collection-section">
          <div className="container">
            <div className="section-header-minimal">
              <div>
                <p className="editorial-kicker">01. Holding the Standard</p>
                <h2 className="section-title">
                  Two silhouettes, lasted without shortcuts.
                </h2>
              </div>
              <span className="meta-line">
                <span>Bench-Lasted in Small Batches</span>
                <span aria-hidden="true">·</span>
                <span>Three Volumes per Length</span>
              </span>
            </div>

            <div className="collection-grid">
              {(Object.keys(BOOT_MODELS) as BootModelId[]).map((mKey) => {
                const boot = BOOT_MODELS[mKey];
                const isSelected = selectedModel === mKey;
                return (
                  <article
                    key={mKey}
                    className={`product-card${isSelected ? ' is-selected' : ''}`}
                  >
                    <div className="product-media">
                      <LuxuryImage
                        src={boot.image}
                        alt={boot.alt}
                        className="product-img"
                      />
                    </div>
                    <div className="product-body">
                      <div className="product-top-meta">
                        <span>BertsiFit™ Last No. 01</span>
                        <span className={boot.isLimited ? 'limited-tag' : ''}>
                          {boot.isLimited ? 'Limited Run' : 'In Stock'}
                        </span>
                      </div>

                      <div className="product-title-row">
                        <h3 className="product-name">{boot.name}</h3>
                        <span className="product-price">${boot.basePrice}</span>
                      </div>

                      <p className="product-summary">{boot.summary}</p>

                      <div className="product-actions">
                        <a
                          href="#reserve"
                          className="btn btn-primary btn-sm"
                          onClick={() => switchModel(mKey)}
                        >
                          Configure The Precision Fit
                        </a>
                        <button
                          type="button"
                          className="btn btn-wheat btn-sm tabular-nums"
                          onClick={() =>
                            pushBootToBag(
                              mKey,
                              boot.defaultFinish,
                              size,
                              volume
                            )
                          }
                        >
                          Reserve · ${boot.basePrice}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: ANATOMICAL FIT COMPARISON + PROMINENT PRECISION FIT GUARANTEE PLEDGE */}
        <section id="bertsifit" className="fit-section">
          <div className="container">
            <div className="fit-grid">
              <div
                className={`comparison-wrap${splitAnimate ? ' is-animating' : ''}`}
                ref={compWrapRef}
                onPointerDown={handleCompPointerDown}
                onPointerMove={handleCompPointerMove}
                onPointerUp={handleCompPointerUp}
                onPointerCancel={handleCompPointerUp}
              >
                <div className="comparison-layer">
                  <LuxuryImage
                    src={comparisonStandardImg}
                    alt="Conventional narrow dress last with flat rigid sole"
                    className="comparison-img"
                  />
                  <span className="comparison-corner-label comparison-corner-right">
                    Conventional Linear Last
                  </span>
                </div>

                <div className="comparison-layer comparison-bertsi">
                  <LuxuryImage
                    src={comparisonBertsiImg}
                    alt="BertsiFit sculpted anatomical boot last"
                    className="comparison-img"
                  />
                  <span className="comparison-corner-label comparison-corner-left">
                    BertsiFit™ 3D Last
                  </span>
                </div>

                <div
                  className="comparison-handle"
                  role="slider"
                  tabIndex={0}
                  aria-label="Compare BertsiFit last against conventional linear last"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(splitPct)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') updateSplit(splitPct - 10, true);
                    if (e.key === 'ArrowRight')
                      updateSplit(splitPct + 10, true);
                  }}
                >
                  <div className="handle-line" />
                  <div className="handle-knob">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 256 256"
                      fill="none"
                      aria-hidden="true"
                    >
                      <polyline
                        points="96 80 48 128 96 176"
                        stroke="currentColor"
                        strokeWidth="22"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="160 80 208 128 160 176"
                        stroke="currentColor"
                        strokeWidth="22"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              <div>
                <p className="editorial-kicker">
                  02. Why We Hold the Line on Sizing
                </p>
                <h2 className="section-title">
                  Two feet of equal length rarely share the same volume.
                </h2>
                <p className="lead-prose">
                  Factory half-sizes add 4.2 mm of length and leave you
                  choosing between loose heels and cramped outer toes.{' '}
                  <strong>
                    BertsiFit™ separates rearfoot lock from forefoot breadth
                  </strong>{' '}
                  so the boot settles cleanly on the first walk.
                </p>

                <ul className="feature-bullets">
                  <li>
                    <strong>Contoured heel cup</strong> holds the Achilles
                    without stiff counter rub
                  </li>
                  <li>
                    <strong>5.5 mm natural cork bed</strong> takes the exact
                    impression of your sole
                  </li>
                  <li>
                    <strong>Tempered steel shank</strong> steadies the midfoot
                    on uneven cobbles
                  </li>
                </ul>

                <div
                  className="segmented-control"
                  role="tablist"
                  aria-label="Comparison view"
                >
                  <button
                    type="button"
                    role="tab"
                    className={`seg-btn${splitPct >= 90 ? ' is-active' : ''}`}
                    aria-selected={splitPct >= 90}
                    onClick={() => updateSplit(94, true)}
                  >
                    BertsiFit™
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={`seg-btn${splitPct > 15 && splitPct < 90 ? ' is-active' : ''}`}
                    aria-selected={splitPct > 15 && splitPct < 90}
                    onClick={() => updateSplit(50, true)}
                  >
                    50 / 50 Split
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={`seg-btn${splitPct <= 15 ? ' is-active' : ''}`}
                    aria-selected={splitPct <= 15}
                    onClick={() => updateSplit(6, true)}
                  >
                    Standard Last
                  </button>
                </div>
              </div>
            </div>

            {/* PROMINENT INTERACTIVE PRECISION FIT GUARANTEE PLEDGE BLOCK */}
            <div id="pledge" ref={pledgeBlockRef} className="pledge-block">
              <div className="pledge-header">
                <div className="pledge-header-copy">
                  <p className="editorial-kicker">
                    The Workshop Standing Pledge · Zero Sizing Compromise
                  </p>
                  <h3 className="pledge-title">
                    The Precision Fit Guarantee: if it does not hold your foot
                    cleanly, we recalibrate it at our expense.
                  </h3>
                  <p className="pledge-sub">
                    Holding the line against standard sizes means standing
                    behind every last we carve. Select any pillar below to read
                    our binding Lviv bench terms.
                  </p>
                </div>

                <span className="meta-line">
                  <span>Signed by Kyiv &amp; Lviv Master Lastmakers</span>
                </span>
              </div>

              <div
                className="pledge-pillars"
                role="tablist"
                aria-label="Precision Fit Guarantee pillars"
              >
                {(Object.keys(PLEDGE_PILLARS) as PledgeId[]).map((pKey) => {
                  const pillar = PLEDGE_PILLARS[pKey];
                  const isActive = activePledgeId === pKey;
                  return (
                    <button
                      key={pKey}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`pledge-pillar-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => setActivePledgeId(pKey)}
                    >
                      <span className="pledge-pillar-index">
                        {pillar.index}
                      </span>
                      <span className="pledge-pillar-label">
                        {pillar.tabTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pledge-detail-panel" role="tabpanel">
                <div className="pledge-metric-box">
                  <span className="pledge-metric-val">
                    {activePledge.metric}
                  </span>
                  <span className="pledge-metric-caption">
                    {activePledge.metricCaption}
                  </span>
                </div>

                <div className="pledge-detail-copy">
                  <h4 className="pledge-detail-heading">
                    {activePledge.heading}
                  </h4>
                  <p className="pledge-detail-body">{activePledge.body}</p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary ea-interactive-btn"
                  onClick={handleClaimPledge}
                >
                  {pledgeAcknowledged
                    ? 'Pledge Active · Calibrate Fit'
                    : 'Calibrate & Claim Pledge'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: CRAFT, REPAIRABILITY & HONEST VALUE */}
        <section id="proof" className="bento-section">
          <div className="container">
            <div className="section-header-minimal">
              <div>
                <p className="editorial-kicker">03. Substance &amp; Proof</p>
                <h2 className="section-title">
                  Holding the line on hide, stitch, and honest price.
                </h2>
              </div>
              <a href="#reserve" className="btn btn-secondary btn-sm">
                The Precision Fit
              </a>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <LuxuryImage
                  src={bentoWeltImg}
                  alt="Close-up of 360-degree Goodyear storm-welt linen stitching and oak-bark leather sole"
                  className="bento-img"
                />
                <div className="bento-scrim-footer">
                  <h3 className="bento-title">
                    Twenty winters on a single pair of uppers.
                  </h3>
                  <p className="bento-sub">
                    <strong>360° Goodyear storm-welt stitching</strong> seals
                    out slush and lets any skilled cobbler replace worn soles
                    cleanly—cutting ten-year footwear waste by{' '}
                    <strong>74%</strong>.
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <div>
                  <div className="meta-line">
                    <span>Direct Workshop Ledger</span>
                    <span aria-hidden="true">·</span>
                    <span>No Wholesale Multipliers</span>
                  </div>
                  <h3 className="bento-title mt-xs">
                    3.1× more invested in leather and lasts—not showroom rent.
                  </h3>
                  <p className="bento-sub text-secondary-ink">
                    By shipping straight from our bench to your door, we deliver{' '}
                    <strong>four-figure European bootmaking</strong> at an
                    honest workshop figure.
                  </p>
                </div>

                <div className="value-comparison">
                  <div className="value-row">
                    <div className="value-row-head">
                      <span className="value-row-title">
                        Bertsi Direct Workshop
                      </span>
                      <span className="value-row-price">$445–$520</span>
                    </div>
                    <div className="value-bar-track">
                      <div className="value-bar-fill value-bar-bertsi" />
                    </div>
                  </div>
                  <div className="value-row">
                    <div className="value-row-head">
                      <span className="value-row-title text-secondary-ink">
                        Traditional Luxury Boutique
                      </span>
                      <span className="value-row-price text-secondary-ink">
                        $980–$1,180
                      </span>
                    </div>
                    <div className="value-bar-track">
                      <div className="value-bar-fill value-bar-retail" />
                    </div>
                  </div>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer-wireframe">
                  <div className="meta-line">
                    <span>Carpathian Hornbeam Last</span>
                    <span aria-hidden="true">·</span>
                    <span>±0.4 mm</span>
                  </div>
                  <h3 className="bento-title">Last No. 01 Wireframe</h3>
                  <p className="bento-sub text-secondary-ink mt-xs">
                    Three-zone volume geometry across heel, arch, and ball.
                  </p>
                </div>
              </article>
            </div>

            <div className="testimonials-grid">
              <blockquote className="testimonial-card">
                <p className="testimonial-quote">
                  “Standard EU 43 dress boots always pinched my outer toes after
                  half a day walking across Podil’s basalt setts. Switching to
                  Bertsi’s 43 Broad Forefoot gave me a quiet, locked heel and
                  zero fatigue through two wet Kyiv winters.”
                </p>
                <footer className="testimonial-author">
                  <span className="author-name">Maksym Kovalenko</span>
                  <span className="author-role">
                    Principal Architect · Kovalenko Architectural Bureau, Kyiv
                  </span>
                </footer>
              </blockquote>

              <blockquote className="testimonial-card">
                <p className="testimonial-quote">
                  “Widening a flat sole only lets the ankle roll. By keeping the
                  rearfoot cup disciplined while opening metatarsal volume,
                  Bertsi lowers peak forefoot pressure by 41% without losing a
                  clean, tailored line.”
                </p>
                <footer className="testimonial-author">
                  <span className="author-name">Dr. Olena Savchuk, PhD</span>
                  <span className="author-role">
                    Biomechanics &amp; Gait Researcher · Lviv Polytechnic Lab
                  </span>
                </footer>
              </blockquote>
            </div>
          </div>
        </section>

        {/* SECTION 5: CONTIGUOUS CONFIGURATOR & GSAP EXCLUSIVE ACCESS */}
        <section id="reserve" className="order-section">
          <div className="container">
            <div className="order-grid">
              <div className="order-gallery-col">
                <div className="order-preview">
                  <LuxuryImage
                    src={activeModel.image}
                    alt={activeModel.alt}
                    className="order-boot-img boot-finish-img"
                    dataFinish={finish}
                    dataVolume={volume}
                  />
                  <div className="order-preview-caption">
                    <span>
                      <strong>{activeModel.name}</strong> ·{' '}
                      {FINISH_META[finish].name}
                    </span>
                    <span className="tabular-nums">
                      {VOLUME_META[volume].code} · {size}
                    </span>
                  </div>
                </div>

                <div
                  className="fit-calibrator-card"
                  ref={calibratorCardRef}
                  id="calibrator-anchor"
                >
                  <div className="calibrator-head">
                    <div>
                      <div className="meta-line">
                        <span>BertsiFit™ Guide</span>
                        <span aria-hidden="true">·</span>
                        <span>30 Seconds</span>
                      </div>
                      <h3 className="calibrator-title">
                        Match Your Last Volume
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCalibratorOpen((prev) => !prev)}
                    >
                      {calibratorOpen ? 'Hide' : 'Open'}
                    </button>
                  </div>

                  {calibratorOpen && (
                    <div className="calibrator-body">
                      <div className="calibrator-field">
                        <span className="calibrator-label">
                          1. Instep &amp; arch profile
                        </span>
                        <div className="calibrator-options">
                          {(
                            [
                              ['low', 'Low'],
                              ['neutral', 'Balanced'],
                              ['high', 'High Instep'],
                            ] as const
                          ).map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              className={`cal-opt-btn${archProfile === val ? ' is-active' : ''}`}
                              onClick={() => {
                                setArchProfile(val);
                                setAppliedDiagnostic(false);
                              }}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="calibrator-field">
                        <span className="calibrator-label">
                          2. Where standard boots feel off
                        </span>
                        <div className="calibrator-options">
                          {(
                            [
                              ['slender', 'Heel Slips'],
                              ['balanced', 'Even Hold'],
                              ['broad', 'Toes Pinch'],
                            ] as const
                          ).map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              className={`cal-opt-btn${forefootShape === val ? ' is-active' : ''}`}
                              onClick={() => {
                                setForefootShape(val);
                                setAppliedDiagnostic(false);
                              }}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="calibrator-result">
                        <div className="calibrator-result-text">
                          <strong>
                            {VOLUME_META[recommendedVolume].name}
                          </strong>
                          <span>
                            {VOLUME_META[recommendedVolume].code} · Recommended
                            fit
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={applyRecommendedProfile}
                        >
                          {appliedDiagnostic && volume === recommendedVolume
                            ? 'Selected'
                            : 'Select Volume'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Contiguous Purchase Panel */}
              <div className="order-panel">
                <div className="meta-line">
                  <span>{activeModel.edition}</span>
                  <span aria-hidden="true">·</span>
                  <span>Protected by Precision Fit Pledge</span>
                </div>

                <h2 className="section-title mt-xs">{activeModel.name}</h2>

                <div className="price-row">
                  <span className="order-price">${activePrice}</span>
                  <span className="price-compare tabular-nums">
                    Direct Workshop · Comparable retail $
                    {activeModel.retailCompare}
                  </span>
                </div>

                {pledgeAcknowledged && (
                  <div className="pledge-active-note" role="status">
                    <strong>Precision Fit Guarantee Attached:</strong> 30-day
                    wear trial and zero-cost Lviv bench volume recalibration
                    logged for this configuration.
                  </div>
                )}

                {/* Model Selector */}
                <div className="config-group">
                  <div className="config-label-row">
                    <span className="config-label">1. Silhouette</span>
                    <span className="config-selected-hint">
                      {activeModel.isLimited ? 'Limited Run' : 'Permanent Line'}
                    </span>
                  </div>
                  <div className="option-row">
                    {(Object.keys(BOOT_MODELS) as BootModelId[]).map((mKey) => {
                      const m = BOOT_MODELS[mKey];
                      return (
                        <button
                          key={mKey}
                          type="button"
                          className={`option-btn${selectedModel === mKey ? ' is-active' : ''}`}
                          onClick={() => switchModel(mKey)}
                        >
                          <span>{m.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Leather Finish */}
                <div className="config-group">
                  <div className="config-label-row">
                    <span className="config-label">2. Calfskin</span>
                    <span className="config-selected-hint">
                      {FINISH_META[finish].tannery}
                    </span>
                  </div>
                  <div className="option-row">
                    {activeModel.availableFinishes.map((fKey) => {
                      const fMeta = FINISH_META[fKey];
                      return (
                        <button
                          key={fKey}
                          type="button"
                          className={`option-btn${finish === fKey ? ' is-active' : ''}`}
                          onClick={() => setFinish(fKey)}
                        >
                          <span
                            className="swatch-swatch"
                            data-tone={fKey}
                            aria-hidden="true"
                          />
                          <span>{fMeta.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Length */}
                <div className="config-group">
                  <div className="config-label-row">
                    <span className="config-label">3. Length</span>
                    <span className="config-selected-hint">True EU / US</span>
                  </div>
                  <div className="size-grid">
                    {SIZE_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`option-btn tabular-nums${size === opt ? ' is-active' : ''}`}
                        onClick={() => setSize(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Volume */}
                <div className="config-group">
                  <div className="config-label-row">
                    <span className="config-label">4. BertsiFit™ Volume</span>
                    <span className="config-selected-hint">
                      {VOLUME_META[volume].code}
                    </span>
                  </div>
                  <div className="volume-stack">
                    {(Object.keys(VOLUME_META) as VolumeId[]).map((vKey) => {
                      const vMeta = VOLUME_META[vKey];
                      return (
                        <button
                          key={vKey}
                          type="button"
                          className={`volume-btn${volume === vKey ? ' is-active' : ''}`}
                          onClick={() => setVolume(vKey)}
                        >
                          <div>
                            <div className="volume-btn-name">{vMeta.name}</div>
                            <div className="volume-btn-desc">{vMeta.desc}</div>
                          </div>
                          <span className="meta-line tabular-nums">
                            {vMeta.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="spec-list">
                  <div className="spec-row">
                    <span className="spec-key">Construction</span>
                    <span className="spec-val">
                      360° Goodyear storm welt · Oak-bark &amp; lug sole
                    </span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-key">In the Box</span>
                    <span className="spec-val">
                      Unvarnished hornbeam &amp; cedar trees · Linen bags
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full tabular-nums"
                  onClick={addToBag}
                >
                  Reserve The Precision Fit — ${activePrice}
                </button>

                <p className="purchase-trust-note">
                  30-day wear trial · Zero-cost Lviv bench volume exchange
                </p>
              </div>
            </div>

            {/* EXCLUSIVE ACCESS WITH SUBTLE GSAP HOVER INPUTS & BUTTONS */}
            <div className="exclusive-access-box" ref={exclusiveBoxRef}>
              <div>
                <p className="editorial-kicker">Exclusive Access</p>
                <h3 className="exclusive-heading">
                  Quiet notice before our next numbered bench run.
                </h3>
                <p className="lead-prose mt-sm">
                  We release small seasonal batches—150 pairs at a time—and host
                  private{' '}
                  <strong>3D last fittings in Kyiv, Lviv, and Vienna</strong>.
                  Leave your name for early bench allocation.
                </p>
              </div>

              <form
                className="exclusive-form"
                onSubmit={handleVipSubmit}
                noValidate
              >
                <div className="exclusive-fields-grid">
                  <input
                    type="text"
                    className="text-input ea-interactive-input"
                    placeholder="Your name"
                    aria-label="Your name for Exclusive Access"
                    value={vipName}
                    onChange={(e) => setVipName(e.target.value)}
                  />
                  <input
                    type="email"
                    className="text-input ea-interactive-input"
                    placeholder="Email address"
                    aria-label="Email address for Exclusive Access"
                    value={vipEmail}
                    onChange={(e) => setVipEmail(e.target.value)}
                  />
                </div>

                <div className="exclusive-actions-row">
                  <div
                    className="exclusive-interest-group"
                    role="group"
                    aria-label="Exclusive Access preference"
                  >
                    <button
                      type="button"
                      className={`btn btn-sm ea-interactive-btn ${
                        vipAllocation === 'limited'
                          ? 'btn-wheat'
                          : 'btn-secondary'
                      }`}
                      onClick={() => setVipAllocation('limited')}
                    >
                      Limited Run Ledger
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ea-interactive-btn ${
                        vipAllocation === 'scan' ? 'btn-wheat' : 'btn-secondary'
                      }`}
                      onClick={() => setVipAllocation('scan')}
                    >
                      3D Last Fitting
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary ea-interactive-btn"
                  >
                    Request Exclusive Access
                  </button>
                </div>

                {vipFeedback && (
                  <p
                    className={`form-feedback${!vipFeedback.success ? ' is-error' : ''}`}
                    role="status"
                  >
                    {vipFeedback.message}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FUNCTIONAL FOOTER */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand-group">
            <span className="footer-brand">Bertsi Boots</span>
            <span aria-hidden="true">·</span>
            <span>Holding the Line in Kyiv &amp; Lviv</span>
          </div>

          <nav className="footer-links" aria-label="Footer">
            <a href="#collection">Collection</a>
            <a href="#pledge">Fit Pledge</a>
            <a href="#proof">Craft</a>
            <a href="#reserve">Configure</a>
          </nav>

          <span>© 2026 Bertsi Boots</span>
        </div>
      </footer>

      {/* SLIDE-OVER BAG DRAWER */}
      <div
        className="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Workshop Bag
          </h2>
          <button
            type="button"
            className="close-btn"
            aria-label="Close bag"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body">
          {confirmedReceipt ? (
            <div className="order-confirmed-card">
              <div className="meta-line">
                <span>Lviv Lasting Bench</span>
                <span aria-hidden="true">·</span>
                <span>Confirmed</span>
              </div>
              <h3 className="order-confirmed-title">
                Docket #{confirmedReceipt.orderCode} Recorded
              </h3>
              <p className="receipt-copy">
                Reserved for <strong>{confirmedReceipt.clientName}</strong> (
                {confirmedReceipt.pairCount}{' '}
                {confirmedReceipt.pairCount === 1 ? 'pair' : 'pairs'}), covered
                under our 30-day Precision Fit Guarantee Pledge.
              </p>
              <div className="spec-list my-xs">
                <div className="spec-row">
                  <span className="spec-key">Destination</span>
                  <span className="spec-val">
                    {confirmedReceipt.destination}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Confirmation</span>
                  <span className="spec-val">{confirmedReceipt.email}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Total</span>
                  <span className="spec-val tabular-nums">
                    ${confirmedReceipt.total}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setConfirmedReceipt(null);
                  setDrawerOpen(false);
                }}
              >
                Close
              </button>
            </div>
          ) : bag.length === 0 ? (
            <div className="drawer-empty">
              <p>Your workshop bag is empty.</p>
              <a
                href="#collection"
                className="btn btn-primary btn-sm"
                onClick={() => setDrawerOpen(false)}
              >
                View Collection
              </a>
            </div>
          ) : (
            <>
              <div className="complimentary-box">
                <strong>Precision Fit Pledge Included:</strong> 30-day wear
                assessment, zero-cost Lviv bench volume exchange, and fitted
                boot trees.
              </div>

              {bag.map((item, idx) => {
                const mMeta = BOOT_MODELS[item.model];
                return (
                  <div
                    key={`${item.model}-${item.finish}-${item.size}-${item.volume}`}
                    className="bag-item"
                  >
                    <LuxuryImage
                      src={mMeta.image}
                      alt={mMeta.name}
                      className="bag-item-thumb boot-finish-img"
                      dataFinish={item.finish}
                    />
                    <div className="bag-item-info">
                      <div className="bag-item-name">{mMeta.name}</div>
                      <div className="bag-item-meta">
                        {FINISH_META[item.finish].name} · {item.size}
                      </div>
                      <div className="bag-item-meta">
                        {VOLUME_META[item.volume].code}
                        {mMeta.isLimited ? ' · Limited Run' : ''}
                      </div>
                      <div className="bag-qty-row">
                        <div className="qty-controls">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label="Decrease quantity"
                            onClick={() => updateBagQty(idx, -1)}
                          >
                            −
                          </button>
                          <span className="bag-qty">{item.qty}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label="Increase quantity"
                            onClick={() => updateBagQty(idx, 1)}
                          >
                            +
                          </button>
                        </div>
                        <span className="bag-line-price">
                          ${item.price * item.qty}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              <form
                id="atelier-checkout-form"
                className="checkout-fields"
                onSubmit={handleCheckoutSubmit}
                noValidate
              >
                <span className="config-label">Dispatch Details</span>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Full name"
                  aria-label="Full name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <input
                  type="email"
                  className="text-input"
                  placeholder="Email address"
                  aria-label="Email address"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
                <input
                  type="text"
                  className="text-input"
                  placeholder="City &amp; postal code"
                  aria-label="City and postal code"
                  value={clientCity}
                  onChange={(e) => setClientCity(e.target.value)}
                />
                {checkoutError && (
                  <p className="form-feedback is-error" role="alert">
                    {checkoutError}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {bag.length > 0 && !confirmedReceipt && (
          <div className="drawer-footer">
            <div className="drawer-total-row">
              <span>Total</span>
              <span className="drawer-total">${totalPrice}</span>
            </div>
            <p className="drawer-shipping-note">
              Worldwide insured courier &amp; Precision Fit Pledge included
            </p>
            <button
              type="submit"
              form="atelier-checkout-form"
              className="btn btn-primary btn-full"
            >
              Confirm Workshop Docket — ${totalPrice}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
