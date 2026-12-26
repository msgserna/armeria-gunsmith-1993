/* =====================================================================
   Gunsmith 1993 - stat engine
   A line-by-line port of Gunsmith.ComputeStats (lua/shared/Gunsmith/Core.lua)
   plus DirtEffects (Fouling.lua) and BarrelEffects (Barrels.lua).
   Runs unchanged under cscript (tests) and in the browser (the app).
   ===================================================================== */
var GSEngine = (function () {

    function has(o, k) { return o && Object.prototype.hasOwnProperty.call(o, k); }
    function keys(o) { var r = []; for (var k in o) if (has(o, k)) r.push(k); return r; }

    /* ---- Core.lua: G.Effectiveness ---------------------------------- */
    // condition is 0..conditionMax (parts use ConditionMax = 100)
    function effectiveness(cond, condMax, conditionScale) {
        if (cond <= 0) return 0;
        var c = cond / Math.max(1, condMax);
        if (conditionScale === "full") return c;
        return 0.5 + 0.5 * c;
    }

    /* ---- Core.lua: G.GunClass --------------------------------------- */
    function gunClass(db, gunFT, caliber) {
        if (caliber === "12") return "shotgun";
        var it = db.items[gunFT];
        var twoHand = it && (it.TwoHandWeapon === true || it.RequiresEquippedBothHands === true);
        if (!twoHand) return "handgun";
        return "rifle";
    }

    /* ---- Ammo.lua: G.CaliberOf -------------------------------------- */
    // a part with setsCaliber overrides the gun's caliber (conversion kits)
    function caliberOf(db, gunFT, assembly) {
        var plat = db.platforms[db.guns[gunFT].platform];
        var slots = (plat && plat.slots) || [];
        for (var i = 0; i < slots.length; i++) {
            var ft = assembly[slots[i].id];
            var def = ft && db.parts[ft];
            if (def && def.setsCaliber) return def.setsCaliber;
        }
        return db.guns[gunFT].caliber || null;
    }

    /* ---- Core.lua: G.FactsOf ---------------------------------------- */
    function factsOf(db, assembly, exceptSlot) {
        var facts = {};
        for (var slotId in assembly) {
            if (!has(assembly, slotId)) continue;
            if (slotId === exceptSlot) continue;
            var def = db.parts[assembly[slotId]];
            if (!def) continue;
            if (def.provides) for (var k in def.provides) if (has(def.provides, k)) facts[k] = def.provides[k];
            if (def.railLength !== undefined) facts.railLength = def.railLength;
        }
        return facts;
    }

    /* ---- Ammo.lua: G.ShotClass -------------------------------------- */
    function shotClass(db, caliber, ammoFT, projectiles) {
        if (!caliber) return null;
        if (caliber === "12") {
            if ((projectiles || 1) <= 1) return "slug";
            var ad = db.ammo[ammoFT];
            return (ad && ad.shot) || "buck";
        }
        return db.K.SHOT_CLASS[caliber] || null;
    }

    /* ---- Fouling.lua: G.ActionOf ------------------------------------ */
    function actionOf(db, platformId) {
        var p = db.platforms[platformId];
        var id = p && p.action;
        return db.K.ACTIONS[id] || db.K.ACTIONS.pistol;
    }

    /* ---- statRule predicates ---------------------------------------- */
    // Each rule's Lua closure was reduced to one of these codes by the extractor.
    function ruleFires(code, ctx) {
        switch (code) {
            case "noStock":
                return !ctx.assembly.stock;
            case "noOptic":
                return !ctx.opticWorking;
            case "noSightsNoOptic":
                return !ctx.opticWorking && !(ctx.facts.rearSight && ctx.facts.frontSight);
            case "unzeroed":
                return ctx.unzeroed === true && ctx.hasOptic;
            default:
                return false;
        }
    }

    /* =================================================================
       compute(db, build) -> result
       build = {
         gun, parts:{slotId:fullType}, ammo, aiming,
         partCond:{slotId:0..100}, fouling, bore, heatShare, bend,
         magType, magCond (0..1), unzeroed, toggles:{slotId:{toggleId:bool}},
         batteryEmpty:{slotId:bool}
       }
       ================================================================= */
    function compute(db, build) {
        var gunFT = build.gun;
        var gun = db.guns[gunFT];
        if (!gun) return null;
        var plat = db.platforms[gun.platform] || { slots: [], slotById: {} };
        var assembly = {};
        var slots = plat.slots || [];
        for (var i = 0; i < slots.length; i++) {
            var sid = slots[i].id;
            if (build.parts && build.parts[sid]) assembly[sid] = build.parts[sid];
        }

        var st = {};
        for (var k in gun.base) if (has(gun.base, k)) st[k] = gun.base[k];

        var cal = caliberOf(db, gunFT, assembly);
        if (cal && db.K.HEARING[cal] !== undefined) st.SoundRadius = db.K.HEARING[cal];

        var cls = gunClass(db, gunFT, cal);
        if (st.HitChance !== undefined) st.HitChance = st.HitChance * (db.K.ACCURACY.baseScale[cls] || 1);

        var partScale = db.K.ACCURACY.partScale;
        var mult = {};
        var weight = gun.baseWeight || 0;
        var trace = [];   // per-part contribution, for the "where does this number come from" view

        for (var si = 0; si < slots.length; si++) {
            var slotId = slots[si].id;
            var ft = assembly[slotId];
            if (!ft) continue;
            var def = db.parts[ft];
            if (!def) continue;
            weight += (def.weight || 0);

            var cond = (build.partCond && build.partCond[slotId] !== undefined) ? build.partCond[slotId] : 100;
            var eff = effectiveness(cond, 100, def.conditionScale);
            var powered = !(def.battery) || !(build.batteryEmpty && build.batteryEmpty[slotId]);
            if (def.battery && def.battery.always && !powered) eff = 0;

            var contrib = { slot: slotId, part: ft, eff: eff, stats: {}, mult: {} };
            if (def.stats) for (var sk in def.stats) {
                if (!has(def.stats, sk)) continue;
                var v = def.stats[sk];
                if (sk === "HitChance" && def.slot !== "optic") v = v * partScale;
                var add = v * eff;
                st[sk] = (st[sk] || 0) + add;
                contrib.stats[sk] = add;
            }
            if (def.mult) for (var mk in def.mult) {
                if (!has(def.mult, mk)) continue;
                var mv = 1 + (def.mult[mk] - 1) * eff;
                mult[mk] = (mult[mk] || 1) * mv;
                contrib.mult[mk] = mv;
            }
            var tg = def.toggles || [];
            for (var ti = 0; ti < tg.length; ti++) {
                var t = tg[ti];
                var on = build.toggles && build.toggles[slotId] && build.toggles[slotId][t.id];
                if (!t.stats || !on) continue;
                if (t.needsPower && !powered) continue;
                if (eff <= 0) continue;
                for (var tk in t.stats) {
                    if (!has(t.stats, tk)) continue;
                    // note: toggle stats are NOT scaled by condition, matching Core.lua
                    var tv = (tk === "HitChance") ? t.stats[tk] * partScale : t.stats[tk];
                    st[tk] = (st[tk] || 0) + tv;
                    contrib.stats[tk] = (contrib.stats[tk] || 0) + tv;
                }
            }
            trace.push(contrib);
        }

        /* ---- statRules (platform, then global) ---- */
        var facts = factsOf(db, assembly);
        var opticFT = assembly.optic || assembly.hkoptic;
        var opticDef = opticFT && db.parts[opticFT];
        var opticCond = (build.partCond && build.partCond[assembly.optic ? "optic" : "hkoptic"]);
        if (opticCond === undefined) opticCond = 100;
        var opticPowered = !(opticDef && opticDef.battery) ||
                           !(build.batteryEmpty && (build.batteryEmpty.optic || build.batteryEmpty.hkoptic));
        var opticWorking = !!opticDef && opticCond > 0 && opticPowered;
        var hasOptic = false;
        for (var ai in assembly) {
            if (!has(assembly, ai)) continue;
            var adef = db.parts[assembly[ai]];
            if (adef && (adef.slot === "optic" || adef.slot === "hkoptic" ||
                        (adef.provides && adef.provides.optic))) hasOptic = true;
        }
        var ctx = { assembly: assembly, facts: facts, opticWorking: opticWorking,
                    hasOptic: hasOptic, unzeroed: build.unzeroed };

        var firedRules = [];
        var allRules = (plat.statRules || []).concat(db.globalStatRules || []);
        for (var ri = 0; ri < allRules.length; ri++) {
            var r = allRules[ri];
            if (!ruleFires(r.code, ctx)) continue;
            firedRules.push(r);
            for (var rk in r.stats) if (has(r.stats, rk)) st[rk] = (st[rk] || 0) + r.stats[rk];
        }

        /* ---- chambered round ---- */
        var round = build.ammo ? db.ammo[build.ammo] : null;
        if (round) {
            if (round.stats) for (var ak in round.stats)
                if (has(round.stats, ak)) st[ak] = (st[ak] || 0) + round.stats[ak];
            if (round.mult) for (var amk in round.mult)
                if (has(round.mult, amk)) mult[amk] = (mult[amk] || 1) * round.mult[amk];
            if (round.jam && st.JamGunChance !== undefined) st.JamGunChance = st.JamGunChance + round.jam;
        }

        for (var mk2 in mult) if (has(mult, mk2) && st[mk2] !== undefined) st[mk2] = st[mk2] * mult[mk2];

        if (st.MaxRange !== undefined) st.MaxRange = db.K.RANGE.reach;
        var sight = db.K.RANGE.sight[cls];
        if (sight !== undefined && st.MaxSightRange !== undefined) st.MaxSightRange = st.MaxSightRange * sight;

        /* ---- part wear on the platform's accuracy / jam slots ---- */
        var wear = plat.wearEffects || {};
        if (wear.accuracySlot && assembly[wear.accuracySlot] && st.HitChance !== undefined) {
            var ac = (build.partCond && build.partCond[wear.accuracySlot] !== undefined)
                     ? build.partCond[wear.accuracySlot] : 100;
            st.HitChance = st.HitChance - Math.floor((100 - ac) / 10);
        }
        if (wear.jamSlot && assembly[wear.jamSlot] && st.JamGunChance !== undefined) {
            var jc = (build.partCond && build.partCond[wear.jamSlot] !== undefined)
                     ? build.partCond[wear.jamSlot] : 100;
            st.JamGunChance = st.JamGunChance + Math.floor((100 - jc) / 25);
        }

        /* ---- Fouling.lua: G.DirtEffects ---- */
        var act = actionOf(db, gun.platform);
        var fouling = build.fouling || 0, bore = build.bore || 0;
        if (st.JamGunChance !== undefined) {
            if (act.step) st.JamGunChance += Math.floor(fouling / act.step);
            if (act.gas) st.JamGunChance += Math.floor(bore / db.K.BORE_GAS_STEP);
        }
        if (act.cylinder && st.RecoilDelay !== undefined)
            st.RecoilDelay += Math.min(db.K.CYLINDER_MAX, Math.floor(fouling / act.cylinder));
        if (st.HitChance !== undefined)
            st.HitChance -= Math.min(db.K.BORE_MAX, Math.floor(bore / db.K.BORE_STEP));

        /* ---- Barrels.lua: G.BarrelEffects ---- */
        var H = db.K.HEAT, BN = db.K.BEND;
        var share = build.heatShare || 0, bend = build.bend || 0;
        if (st.HitChance !== undefined) {
            if (share > H.hot) {
                var lost = (share - H.hot) / (H.warp - H.hot) * H.hitMax;
                st.HitChance -= Math.min(H.hitMax, Math.floor(lost + 0.5));
            }
            st.HitChance -= Math.min(BN.hitMax, Math.floor(bend / BN.hitStep));
        }

        /* ---- magazine ---- */
        if (build.magType && st.JamGunChance !== undefined) {
            var mdef = db.magazines[build.magType];
            st.JamGunChance += (mdef && mdef.jam) || 0;
            var mc = (build.magCond === undefined) ? 1 : build.magCond;
            st.JamGunChance += Math.floor((1 - mc) * 100 / 25);
        }

        st.Weight = weight;
        st.AimingPerkHitChanceModifier = db.K.ACCURACY.perLevel[cls];

        /* ---- Core.lua: G.WorkingCondition / G.ApplyCondition ---- */
        var working = 1, wp = [wear.accuracySlot, wear.jamSlot];
        for (var wi = 0; wi < wp.length; wi++) {
            if (!wp[wi] || !assembly[wp[wi]]) continue;
            var wc = (build.partCond && build.partCond[wp[wi]] !== undefined) ? build.partCond[wp[wi]] : 100;
            working = Math.min(working, wc / 100);
        }
        var gunMax = (db.items[gunFT] && db.items[gunFT].ConditionMax) || 10;
        var gunCond = Math.max(1, Math.min(gunMax, Math.ceil(working * gunMax - 0.001)));

        /* ---- Core.lua: G.ApplyNightSight ---- */
        var lowLight = 0;
        for (var li in assembly) {
            if (!has(assembly, li)) continue;
            var ld = db.parts[assembly[li]];
            var lc = (build.partCond && build.partCond[li] !== undefined) ? build.partCond[li] : 100;
            if (ld && ld.lowLight && lc > 0 && !(ld.battery && build.batteryEmpty && build.batteryEmpty[li])) lowLight = Math.max(lowLight, ld.lowLight);
        }
        var ints = ["HitChance", "AimingTime", "RecoilDelay", "MaxRange", "MaxSightRange",
                    "MinSightRange", "CriticalChance", "SoundRadius", "ReloadTime", "JamGunChance"];
        for (var ii = 0; ii < ints.length; ii++) {
            var ik = ints[ii];
            if (st[ik] !== undefined) st[ik] = Math.max(0, Math.floor(st[ik] + 0.5));
        }
        if (st.JamGunChance !== undefined)
            st.JamGunChance = Math.floor(st.JamGunChance * db.K.JAM_SCALE * 100 + 0.5) / 100;

        var proj = (round && round.projectiles) || gun.projectiles || 1;
        proj = Math.min(proj, db.K.MAX_PELLETS);
        var sc = shotClass(db, cal, build.ammo, proj);

        return {
            stats: st, caliber: cal, gunClass: cls, shotClass: sc, action: act,
            assembly: assembly, facts: facts, trace: trace, rules: firedRules,
            projectiles: proj, pierce: (round && round.pierce) || 1,
            gunCond: gunCond, gunMax: gunMax, lowLight: lowLight, capacity: capacity(db, gunFT, assembly, build.magType),
            missing: missingRequired(db, gunFT, assembly),
            fireModes: fireModes(db, gunFT, assembly)
        };
    }

    /* ---- Core.lua: G.MissingRequired -------------------------------- */
    function missingRequired(db, gunFT, assembly) {
        var plat = db.platforms[db.guns[gunFT].platform];
        var out = [], slots = (plat && plat.slots) || [];
        for (var i = 0; i < slots.length; i++)
            if (slots[i].required && !assembly[slots[i].id]) out.push(slots[i]);
        return out;
    }

    /* ---- Core.lua: G.FireModesFor ----------------------------------- */
    function scriptModes(db, gunFT) {
        var f = db.items[gunFT] && db.items[gunFT].FireModePossibilities;
        return f ? String(f).split("/") : ["Single"];
    }
    function fireModes(db, gunFT, assembly) {
        var gun = db.guns[gunFT], plat = db.platforms[gun.platform], base = scriptModes(db, gunFT), modes = null, i;
        var fc = (plat && plat.fireControl) || [], facts = factsOf(db, assembly);
        for (i = 0; i < fc.length && !modes; i++) {
            var ok = true, rq = fc[i].requires || {};
            for (var k in rq) if (has(rq, k) && facts[k] !== rq[k]) ok = false;
            if (ok) modes = fc[i].modes;
        }
        var out = [];
        for (i = 0; i < base.length; i++) if (base[i] === "Safe" && !plat.noSafety) out.push("Safe");
        modes = modes || base;
        for (i = 0; i < modes.length; i++) if (modes[i] !== "Safe") out.push(modes[i]);
        return { modes: out, burstSize: plat.burstSize || 3 };
    }

    /* ---- Internal.lua: G.ApplyCapacity / Core.lua: G.MagazineCapacity ---- */
    function isInternal(db, gunFT) { return !(db.items[gunFT] && db.items[gunFT].MagazineType); }
    function capacity(db, gunFT, assembly, magType) {
        if (!isInternal(db, gunFT)) return (db.items[magType] && db.items[magType].MaxAmmo) || null;
        var c = db.guns[gunFT].capacity;
        if (!c) return db.items[gunFT].MaxAmmo || null;
        for (var k in assembly) if (has(assembly, k) && db.parts[assembly[k]]) c += db.parts[assembly[k]].capacity || 0;
        return c;
    }

    /* ---- Core.lua: G.MagazineFits / G.MagazineTypesFor ---- */
    function magazines(db, gunFT, assembly) {
        var out = [], facts = factsOf(db, assembly), cal = caliberOf(db, gunFT, assembly);
        if (isInternal(db, gunFT)) return out;
        for (var ft in db.magazines) {
            if (!has(db.magazines, ft)) continue;
            var d = db.magazines[ft];
            if (partFitsPlatform(db, d, db.guns[gunFT].platform) && caliberFits(db, d, gunFT, cal) && !requirementBlocker(db, d, facts)) out.push(ft);
        }
        return out;
    }
    /* =================================================================
       Compatibility: can this part go in this slot right now?
       Ports G.PartFitsPlatform, G.GunLockFits, G.CaliberFits,
       G.RequirementBlocker, G.SpaceConflict and G.SlotHint.
       ================================================================= */
    function partFitsPlatform(db, def, platformId) {
        if (!def) return false;
        if (def.platform === platformId) return true;
        if (def.shared) {
            var plat = db.platforms[platformId];
            return !!(plat && plat.slotById[def.slot]);
        }
        var ps = def.platforms || [];
        for (var i = 0; i < ps.length; i++) if (ps[i] === platformId) return true;
        return false;
    }

    function gunLockFits(db, def, gunFT) {
        if (!def) return true;
        if (def.guns) {
            var ok = false;
            for (var i = 0; i < def.guns.length; i++) if (def.guns[i] === gunFT) ok = true;
            if (!ok) return false;
        }
        var gun = db.guns[gunFT];
        var only = gun && gun.onlyParts && def.slot && gun.onlyParts[def.slot];
        if (only) {
            for (var j = 0; j < only.length; j++) if (only[j] === def.fullType) return true;
            return false;
        }
        return true;
    }

    function caliberFits(db, def, gunFT, currentCal) {
        if (!gunLockFits(db, def, gunFT)) return false;
        var own = db.guns[gunFT].caliber;
        if (!(def.caliber || def.calibers)) return currentCal ? (!own || currentCal === own) : true;
        var cal = currentCal || own, cs = def.calibers || [];
        if (def.caliber && def.caliber === cal) return true;
        for (var i = 0; i < cs.length; i++) if (cs[i] === cal) return true;
        return false;
    }
    function factText(db, k, v) {
        var f = db.facts[k];
        if (f) return String((db.tr && db.tr[f]) || f).replace("%s", String(v)).replace(" ()", "");
        return k + " = " + v;
    }

    // returns null when the part fits, or a reason string when it does not
    function requirementBlocker(db, def, facts) {
        if (def.footprint && facts.railLength && def.footprint > facts.railLength + db.K.RAIL_OVERHANG)
            return "Demasiado largo para este raíl: necesita " + def.footprint +
                   " mm y el raíl mide " + facts.railLength + " mm";
        for (var k in def.requires || {}) {
            if (!has(def.requires, k)) continue;
            if (facts[k] !== def.requires[k]) return "Necesita " + factText(db, k, def.requires[k]);
        }
        for (var k2 in def.requiresNot || {}) {
            if (!has(def.requiresNot, k2)) continue;
            if (facts[k2] === def.requiresNot[k2]) return "No compatible con " + factText(db, k2, def.requiresNot[k2]);
        }
        if (def.requiresAny && def.requiresAny.length) {
            var texts = [];
            for (var i = 0; i < def.requiresAny.length; i++) {
                var set = def.requiresAny[i], ok = true, parts = [];
                for (var sk in set) {
                    if (!has(set, sk)) continue;
                    parts.push(factText(db, sk, set[sk]));
                    if (facts[sk] !== set[sk]) ok = false;
                }
                if (ok) return null;
                texts.push(parts.join(" y "));
            }
            return "Necesita " + texts.join(" o ");
        }
        return null;
    }

    // Core.lua G.SpaceConflict: another installed part claims the same space
    function spaceConflict(db, gunFT, assembly, slotId, partFT) {
        var def = db.parts[partFT];
        if (!def) return null;
        var plat = db.platforms[db.guns[gunFT].platform];
        var slots = (plat && plat.slots) || [];
        for (var i = 0; i < slots.length; i++) {
            var oid = slots[i].id;
            if (oid === slotId) continue;
            var oft = assembly[oid];
            if (!oft) continue;
            var odef = db.parts[oft];
            if (!odef) continue;
            for (var k in def.occupies || {}) {
                if (!has(def.occupies, k)) continue;
                if (odef.occupies && odef.occupies[k]) return { slot: oid, part: oft, space: def.occupies[k] };
            }
        }
        return null;
    }

    // Every part that could be chosen for one slot, each marked fits/why not
    function candidates(db, gunFT, assembly, slotId) {
        var gun = db.guns[gunFT];
        var plat = db.platforms[gun.platform];
        var slot = plat.slotById[slotId];
        if (!slot) return [];
        var facts = factsOf(db, assembly, slotId);
        var out = [];
        for (var ft in db.parts) {
            if (!has(db.parts, ft)) continue;
            var def = db.parts[ft];
            if (def.slot !== slotId) continue;
            if (!partFitsPlatform(db, def, gun.platform)) continue;
            var reason = null;
            if (!gunLockFits(db, def, gunFT)) reason = "No encaja en esta arma";
            else if (!caliberFits(db, def, gunFT)) reason = "Calibre incompatible";
            else reason = requirementBlocker(db, def, facts);
            if (!reason) {
                var sc2 = spaceConflict(db, gunFT, assembly, slotId, ft);
                if (sc2) reason = "Otra pieza ya usa " + ((db.tr && db.tr[sc2.space]) || sc2.space);
            }
            out.push({ fullType: ft, def: def, fits: !reason, reason: reason });
        }
        return out;
    }

    // Core.lua G.SlotHint: why a slot cannot be used yet
    function slotHint(db, gunFT, assembly, slotId) {
        var plat = db.platforms[db.guns[gunFT].platform];
        var s = plat.slotById[slotId];
        if (!s || assembly[slotId]) return null;
        if (s.parent && !assembly[s.parent]) {
            var ps = plat.slotById[s.parent];
            return "Primero hace falta: " + ((ps && ((db.tr && db.tr[ps.label]) || ps.label)) || s.parent);
        }
        if (s.showIf) {
            var f = factsOf(db, assembly);
            if (f[s.showIf] === undefined) return "Necesita " + factText(db, s.showIf, "");
        }
        return null;
    }

    function prune(db, gunFT, assembly) {
        var removed = [], again = true, plat = db.platforms[db.guns[gunFT].platform];
        while (again) {
            again = false;
            for (var i = 0; i < plat.slots.length; i++) {
                var id = plat.slots[i].id, ft = assembly[id];
                if (!ft) continue;
                var def = db.parts[ft], par = plat.slots[i].parent;
                if ((par && !assembly[par]) || !partFitsPlatform(db, def, plat.id) || !caliberFits(db, def, gunFT) ||
                    requirementBlocker(db, def, factsOf(db, assembly, id)) || spaceConflict(db, gunFT, assembly, id, ft)) {
                    removed.push(ft); delete assembly[id]; again = true;
                }
            }
        }
        return removed;
    }

    /* ---- Ballistics.lua helpers ------------------------------------- */
    function falloffMult(db, cls, d) {
        var f = cls && db.K.BALLISTICS.falloff[cls];
        if (!f || !d || d <= f.near) return 1;
        if (d >= f.far) return f.farMult;
        return 1 - (1 - f.farMult) * (d - f.near) / (f.far - f.near);
    }
    function armorPen(db, cls, caliber, ammoFT) {
        var def = db.ammo[ammoFT];
        if (def && def.armorPen !== undefined) return def.armorPen;
        var a = db.K.BALLISTICS.armor;
        var pen = (cls && a[cls]) || 0;
        var std = a.stdPierce[caliber];
        if (pen > 0 && std && def && def.pierce) pen = pen + a.perPierce * (def.pierce - std);
        return Math.max(0, Math.min(a.max, pen));
    }
    function punchOf(db, cls, ammoFT) {
        var B = db.K.BALLISTICS;
        var def = db.ammo[ammoFT];
        if (def && def.punch !== undefined) return def.punch;
        var p = B.punch[cls] !== undefined ? B.punch[cls] : B.punch.pistol;
        var words = (" " + ((def && def.label) || "") + " " + (ammoFT || ""))
                    .toLowerCase().replace(/[^a-z0-9]/g, " ");
        words = " " + words + " ";
        if (B.punch.apRounds[ammoFT] || words.indexOf(" ap ") >= 0) return p * B.punch.ap;
        if (words.indexOf("jhp") >= 0 || words.indexOf("hollow") >= 0 || words.indexOf("hydra") >= 0 ||
            words.indexOf(" soft point ") >= 0 || words.indexOf(" hp ") >= 0 || words.indexOf(" sp ") >= 0)
            return p * B.punch.soft;
        return p;
    }

    return {
        compute: compute, candidates: candidates, slotHint: slotHint,
        caliberOf: caliberOf, factsOf: factsOf, gunClass: gunClass, shotClass: shotClass,
        effectiveness: effectiveness, partFitsPlatform: partFitsPlatform,
        requirementBlocker: requirementBlocker, spaceConflict: spaceConflict,
        fireModes: fireModes, magazines: magazines, capacity: capacity, isInternal: isInternal, prune: prune, missingRequired: missingRequired,
        falloffMult: falloffMult, armorPen: armorPen, punchOf: punchOf,
        actionOf: actionOf
    };
})();

if (typeof module !== "undefined" && module.exports) module.exports = GSEngine;

/* Project Zomboid 42.23 firearm maths, ported from the bytecode of projectzomboid.jar
   (zombie/CombatManager, zombie/combat/CombatConfigKey, HandWeapon, IsoPlayer, IsoGameCharacter, IsoZombie).
   c = { aiming, strength, nimble, marksman, eagle, shortSighted, dextrous, thumbs, outdoors,
         panic, stress, tired, endurance, drunk, heavy (0-4), pain (0-100),
         dist, aimed (0-1), moving (0-70), outside, wind, rain, fog (0-1), light (0-1), prone,
         mMoodle, mWeather, mJam, toughness (1-4) }                                       */
var PZ = (function () {
    var C = { PB: 3.5, PB_BONUS: 40, PB_DROP: 0.7, SL_BASE: 15, SL_PRONE: 2, SL_AIM: 0.1, OPT_BONUS: 15, OPT_DROP: 4, OPT_INC: 0.3,
              MIN: 5, MAX_START: 95, MAX: 100, MARKSMAN: 20, PAIN: 0.1, WIND: 6, WIND_AIM: 0.2, WIND_MARKSMAN: 0.6, RAIN: 0.5, FOG: 10,
              LIGHT: 0.75, LIGHT_PEN: 50, NPC_DMG: 1.5, WEAPON_LVL0: 0.3, HEAD: 3, LIMB: 0.05, PIERCED: 5, BEHIND: 1.5 };

    function recoil(st, c) { return Math.max(0, Math.floor(st.RecoilDelay * (1 - c.aiming / 40) * (1 - (-10 + c.strength * 2) / 40))); }
    function sights(st, c) {
        var min = st.MinSightRange * (1 - c.aiming / 30);
        return { min: min, max: c.shortSighted ? min : st.MaxSightRange * (1 + c.aiming / 30) * (c.eagle ? 1.2 : 1) };
    }
    function aimDelay(st, c) { return st.AimingTime * (c.dextrous ? 0.8 : c.thumbs ? 1.2 : 1) * (1 - c.aimed); }

    function distSightless(d, prone) {
        if (d > C.PB) return (C.PB - d) * (C.SL_BASE + (C.PB - d) * -C.PB_DROP);
        if (d < C.PB) return (C.PB - d) / C.PB * C.PB_BONUS * (prone ? C.SL_PRONE : 1);
        return 0;
    }
    function distSight(d, min, max) {
        if (d < min) return d > C.PB ? (d - min) * (C.OPT_DROP + (d - min) * -C.OPT_INC) : 0;
        if (d > max) return -((d - max) * (C.OPT_DROP + (d - max) * C.OPT_INC));
        if (max <= min) return C.OPT_BONUS;
        return C.OPT_BONUS * Math.exp(-Math.pow(d - (min + (max - min) * 0.5), 2) / Math.pow(2 * (max - min) / 7, 2));
    }
    function aimPenSightless(del, d) {
        if (d < C.PB) return del * d / C.PB;
        if (d > C.PB) return del * (1 + (d - C.PB * C.SL_AIM));
        return del;
    }
    function aimPen(del, d, min, max) {
        if (min > -1 && d >= min && d <= max) {
            var h = (max - min) * 0.5;
            del = del * (1 - (1 - (h ? Math.abs(d - (min + h)) / h : 0)) * 0.25);
        } else if (d > max) del = del * (1 + (d - max) * 0.1);
        return del * (d < C.PB ? d / C.PB : 1);
    }
    function distanceMod(st, c) {
        var s = sights(st, c), del = aimDelay(st, c), d = c.dist;
        return Math.max(distSightless(d, c.prone) - aimPenSightless(del, d), distSight(d, s.min, s.max) - aimPen(del, d, s.min, s.max));
    }
    function movePen(c) { var m = c.moving * (1 - (c.aiming + c.nimble) / 40), d = c.dist; return d < 10 ? m * d / 10 : m * (1 + (d - 10) * 0.07); }
    function moodlePen(c) {
        var d = c.dist;
        return (c.panic * (4 + d * 0.5) + c.stress * (4 + d * 0.5) + c.tired * 2.5 + c.endurance * 2.5 + c.drunk * (4 + d * 0.5)) * c.mMoodle;
    }
    function weatherPen(c, lowLight) {
        var p = 0, d = c.dist;
        if (c.outside) {
            p = c.wind * (C.WIND - c.aiming * C.WIND_AIM) * d * (c.marksman ? C.WIND_MARKSMAN : 1) + c.rain * d * C.RAIN;
            p = p * (c.outdoors ? 1 : 1.5) + c.fog * C.FOG * d;
            p = p * Math.min(d / C.PB, 1) * c.mWeather;
        }
        if (c.light < C.LIGHT) p += Math.max(0, C.LIGHT_PEN * (1 - c.light / C.LIGHT)) - lowLight;
        return p;
    }
    /* CombatManager.calculateHitChanceData, on foot, target standing still */
    function hit(st, c, lowLight) {
        var h = Math.min(st.HitChance, C.MAX_START) + st.AimingPerkHitChanceModifier * c.aiming, p = {};
        p.arma = Math.min(st.HitChance, C.MAX_START); p.punteria = st.AimingPerkHitChanceModifier * c.aiming;
        p.distancia = distanceMod(st, c); h += p.distancia;
        if (c.marksman) { h += C.MARKSMAN; p.tirador = C.MARKSMAN; }
        p.movimiento = -movePen(c); p.dolor = -c.pain * C.PAIN; p.clima = -weatherPen(c, lowLight || 0); p.estado = -moodlePen(c);
        var pen = -(p.movimiento + p.dolor + p.clima + p.estado);
        if (c.dist < C.PB) { var f = c.dist / C.PB; pen = pen * f / 5; h = f > 0 ? h / (f * 1.1) : (h > 0 ? 1e6 : -1e6); }
        h = Math.max(C.MIN, Math.min(C.MAX, Math.floor(h - pen)));
        return { chance: h, parts: p };
    }
    /* IsoPlayer.calculateCritChance, ranged branch, against a zombie that has seen you */
    function crit(st, item, c, lowLight) {
        var v = st.CriticalChance + (item.AimingPerkCritModifier || 0) * c.aiming + distanceMod(st, c) - moodlePen(c) - weatherPen(c, lowLight || 0) - movePen(c);
        if (c.marksman) v += 10;
        v -= c.endurance * 5 + c.heavy * 5 + c.panic * 1.3;
        if (c.toughness === 1) v -= 6; if (c.toughness === 3) v += 6;
        return Math.floor(Math.max(10, Math.min(90, v)));
    }
    /* damage multiplier from weapon numbers to zombie health, unarmoured, from the front */
    function damageScale(pellets) { return C.NPC_DMG * C.WEAPON_LVL0 * (pellets ? 2 : 1); }
    function critMult(item) { return Math.max(2, item.CritDmgMultiplier || 2); }
    function health(t) { return { 1: [3.5, 3.8], 2: [1.8, 2.1], 3: [0.5, 0.8], 4: [0.5, 3.8] }[t]; }

    /* HandWeapon.checkJam after the mod's ApplyStats correction; result in % per shot */
    function jam(st, item, r, c, racking) { // bolt and pump guns are only checked while racking, without the penalty for low skill
        if (c.mJam <= 0) return 0;
        var cj = r.gunCond >= r.gunMax ? 0 : (r.gunMax - r.gunCond) / (8 * r.gunCond / r.gunMax);
        var set = Math.max(0, st.JamGunChance - cj / c.mJam);
        if (set * c.mJam === 0) return 0;
        var weak = !racking && !item.RackAfterShoot && !item.ManuallyRemoveSpentRounds && ((c.aiming < 3 && c.strength < 5) || (c.aiming < 5 && c.strength < 3));
        return set * c.mJam + (weak ? 0.5 : 0) + cj;
    }
    /* Internal.lua G.SetReloadSpeed */
    function reloadSpeed(level, panic) { return 0.8 + level * 0.10 - panic * 0.05; }

    return { C: C, hit: hit, crit: crit, recoil: recoil, sights: sights, distanceMod: distanceMod, jam: jam, health: health,
             damageScale: damageScale, critMult: critMult, reloadSpeed: reloadSpeed };
})();

/* Which picture layers make up a gun. Port of G.FrameFor (Core.lua) and the preview loop in Window.lua */
var GSLayers = (function () {
    function frameFor(db, gunFT, a, mag) {
        var g = db.guns[gunFT], p = db.platforms[g.platform], f = g.defaultFrame || "", d;
        if (p.frameSlot) { d = db.parts[a[p.frameSlot]]; if (d && d.frame) f = d.frame; }
        if (g.frameSwap && f.indexOf(g.frameSwap.from) === 0) f = g.frameSwap.to + f.substring(g.frameSwap.from.length);
        if (p.frameSuffixSlot) { d = db.parts[a[p.frameSuffixSlot]]; if (d && d.frameSuffix) f += d.frameSuffix; }
        if (p.magazineFrames && mag && db.magazines[mag] && db.magazines[mag].frameTag) f += db.magazines[mag].frameTag;
        return f;
    }
    function layers(db, gunFT, a, mag) {
        var g = db.guns[gunFT], p = db.platforms[g.platform], f = frameFor(db, gunFT, a, mag), out = [], i, m;
        m = /Frame(\d+F?)/.exec(f) || /(\d+)$/.exec(f); var suf = m ? m[1] : "";
        m = /^(.*?)_Frame/.exec(f); var pre = m ? m[1] : "";
        for (i = 0; i < p.drawOrder.length; i++) {
            var k = p.drawOrder[i], n = null;
            if (k === "BASE") n = g.baseLayer || p.baseLayer;
            else if (a[k] && db.parts[a[k]]) {
                n = db.parts[a[k]].preview;
                if (n && typeof n === "object") n = n[p.id];
                if (n) n = n.replace(/%g/g, pre).replace(/%f/g, suf);
            }
            if (n) out.push({ slot: k, name: n });
        }
        return out;
    }
    return { layers: layers, frameFor: frameFor };
})();
