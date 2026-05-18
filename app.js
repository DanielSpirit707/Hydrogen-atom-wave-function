/**
 * app.js
 * Hydrogen Atom Quantum Mechanics Visualizer
 */

// Math Utility Functions - Optimized
const memoFac = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800, 39916800, 479001600];
const factorial = (n) => {
    if (n < memoFac.length) return memoFac[n];
    let res = memoFac[memoFac.length - 1];
    for (let i = memoFac.length; i <= n; i++) {
        res *= i;
        memoFac[i] = res;
    }
    return res;
};

// Associated Laguerre Polynomials L_{n}^{k}(x)
const laguerre = (n, k, x) => {
    let sum = 0;
    for (let m = 0; m <= n; m++) {
        let coeff = (Math.pow(-1, m) * factorial(n + k)) / 
                    (factorial(n - m) * factorial(k + m) * factorial(m));
        sum += coeff * Math.pow(x, m);
    }
    return sum;
};

// Radial Wavefunction R_{nl}(r)
// a0 is normalized to 1
const radialWavefunction = (n, l, r) => {
    const rho = 2 * r / n;
    const norm = Math.sqrt(
        Math.pow(2 / n, 3) * 
        (factorial(n - l - 1) / (2 * n * factorial(n + l)))
    );
    const L = laguerre(n - l - 1, 2 * l + 1, rho);
    return norm * Math.exp(-rho / 2) * Math.pow(rho, l) * L;
};

// Associated Legendre Polynomials P_{l}^{m}(x)
const assocLegendre = (l, m, x) => {
    // Recurrence relation implementation for stability
    m = Math.abs(m);
    if (m > l) return 0;
    
    // P_m^m(x)
    let pmm = 1.0;
    if (m > 0) {
        let sign = (m % 2 === 0) ? 1 : -1;
        let dfac = 1;
        for (let i = 1; i <= m; i++) dfac *= (2 * i - 1);
        pmm = sign * dfac * Math.pow(1 - x * x, m / 2.0);
    }
    if (l === m) return pmm;

    // P_{m+1}^m(x)
    let pmmp1 = x * (2 * m + 1) * pmm;
    if (l === m + 1) return pmmp1;

    // P_l^m(x)
    let plm = 0;
    for (let ll = m + 2; ll <= l; ll++) {
        plm = (x * (2 * ll - 1) * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
        pmm = pmmp1;
        pmmp1 = plm;
    }
    return plm;
};

// Real Spherical Harmonics |Y_{l}^{m}|^2 as probability density part
const sphericalHarmonicSq = (l, m, theta, phi) => {
    const x = Math.cos(theta);
    const absM = Math.abs(m);
    const P = assocLegendre(l, absM, x);
    
    const norm = ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - absM) / factorial(l + absM));
    let angularSq = norm * P * P;

    if (m === 0) {
        return angularSq;
    } else if (m > 0) {
        return angularSq * 2 * Math.pow(Math.cos(m * phi), 2);
    } else {
        return angularSq * 2 * Math.pow(Math.sin(m * phi), 2);
    }
};

// DOM Elements
const nSlider = document.getElementById('n-slider');
const lSlider = document.getElementById('l-slider');
const mSlider = document.getElementById('m-slider');
const nNum = document.getElementById('n-num');
const lNum = document.getElementById('l-num');
const mNum = document.getElementById('m-num');
const lHint = document.getElementById('l-hint');
const mHint = document.getElementById('m-hint');

const valN = document.getElementById('val-n');
const valL = document.getElementById('val-l');
const valM = document.getElementById('val-m');

const orbitalTypeTxt = document.getElementById('orbital-type');
const energyValTxt = document.getElementById('energy-val');
const expR = document.getElementById('exp-r');
const expR2 = document.getElementById('exp-r2');
const exp1R = document.getElementById('exp-1-r');
const exp1R2 = document.getElementById('exp-1-r2');
const dynamicFormula = document.getElementById('dynamic-formula');

let currentN = 3;
let currentL = 1;
let currentM = 0;

const orbitalLetters = ['s', 'p', 'd', 'f', 'g'];

// Physics Expectations
const updateExpectations = () => {
    let n = currentN;
    let l = currentL;
    
    // Energy E = -13.6 / n^2
    let E = -13.605693 / (n * n);
    energyValTxt.innerHTML = `${E.toFixed(4)} eV`;
    orbitalTypeTxt.innerHTML = `${n}${orbitalLetters[l]}`;

    // Expectations
    let r_val = 0.5 * (3 * n * n - l * (l + 1));
    let r2_val = 0.5 * n * n * (5 * n * n + 1 - 3 * l * (l + 1));
    let R1_val = 1 / (n * n);
    let R2_val = 1 / (Math.pow(n, 3) * (l + 0.5));

    expR.innerHTML = r_val.toFixed(2);
    expR2.innerHTML = r2_val.toFixed(2);
    exp1R.innerHTML = R1_val.toFixed(3);
    exp1R2.innerHTML = R2_val.toFixed(3);
};

// 2D Plots
const update2DPlots = () => {
    let rs = [];
    let waves = [];
    let probs = [];
    
    // Auto scale range based on N
    let maxR = 4 * currentN * currentN + 5;
    let steps = 400;
    
    let maxProbR = 0;
    
    for (let i = 0; i <= steps; i++) {
        let r = (i / steps) * maxR;
        let R_val = radialWavefunction(currentN, currentL, r);
        let prob = r * r * R_val * R_val;
        
        rs.push(r);
        waves.push(R_val);
        probs.push(prob);
        
        if (prob > maxProbR) maxProbR = prob;
    }

    // Trace for Wavefunction
    let traceWave = {
        x: rs,
        y: waves,
        type: 'scatter',
        mode: 'lines',
        line: { color: '#66fcf1', width: 2 },
        name: 'R(r)'
    };
    
    let layoutWave = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#c5c6c7' },
        title: { text: "徑向波函數 R(r)", font: { size: 14 } },
        xaxis: { title: "距離 r (a₀)", gridcolor: '#333' },
        yaxis: { title: "R(r)", gridcolor: '#333' },
        margin: { l: 50, r: 20, t: 40, b: 40 }
    };

    // Trace for Probability
    let traceProb = {
        x: rs,
        y: probs,
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy', // Create area chart
        fillcolor: 'rgba(69, 162, 158, 0.3)',
        line: { color: '#45a29e', width: 2 },
        name: 'P(r)'
    };

    let layoutProb = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#c5c6c7' },
        title: { text: "徑向機率密度 r²|R(r)|²", font: { size: 14 } },
        xaxis: { title: "距離 r (a₀)", gridcolor: '#333' },
        yaxis: { title: "機率密度", gridcolor: '#333' },
        margin: { l: 50, r: 20, t: 40, b: 40 }
    };

    Plotly.react('plot-2d-wave', [traceWave], layoutWave, {displayModeBar: false});
    Plotly.react('plot-2d-prob', [traceProb], layoutProb, {displayModeBar: false});
    
    return { maxProbR, maxR };
};

// 3D Volume Rendering (Isosurfaces) - Safe Resolution
const generate3DVolume = (maxR) => {
    let xVolume = [];
    let yVolume = [];
    let zVolume = [];
    let valVolume = [];

    // 極限安全網格大小，避免 WebGL 崩潰 (32x32x32 = 32,768 點)
    const gridSize = 32; 
    const step = (2 * maxR) / (gridSize - 1);

    let maxVal = 0;

    for (let i = 0; i < gridSize; i++) {
        let x = -maxR + i * step;
        for (let j = 0; j < gridSize; j++) {
            let y = -maxR + j * step;
            for (let k = 0; k < gridSize; k++) {
                let z = -maxR + k * step;
                
                let r = Math.sqrt(x*x + y*y + z*z);
                let prob = 0;
                
                // Plotly 等值面需求一個完美的矩陣，不能略過點不塞入，否則會破圖不見
                if (r <= maxR) {
                    let theta = Math.acos(z / (r === 0 ? 1e-10 : r));
                    let phi = Math.atan2(y, x);
                    if (phi < 0) phi += 2 * Math.PI;

                    let Rval = radialWavefunction(currentN, currentL, r);
                    let Ysq = sphericalHarmonicSq(currentL, currentM, theta, phi);
                    
                    prob = Rval * Rval * Ysq;
                    if (prob > maxVal) maxVal = prob;
                }

                xVolume.push(x);
                yVolume.push(y);
                zVolume.push(z);
                valVolume.push(prob);
            }
        }
    }
    
    return { x: xVolume, y: yVolume, z: zVolume, val: valVolume, maxVal: maxVal, maxR: maxR };
};

const update3DPlot = async () => {
    let plotContainer = document.getElementById('plot-3d');
    let overlay = document.getElementById('loading-overlay');
    
    if (overlay) overlay.style.display = 'flex';
    
    // 稍微暫停讓 loading 動畫浮現
    await new Promise(r => setTimeout(r, 60));
    
    let { maxProbR, maxR } = update2DPlots();
    let volData = generate3DVolume(maxR);
    
    // 等機率面設定 (Isosurface) - 將機率外殼分成 3-4 層包覆
    let isomin = volData.maxVal * 0.05; 
    
    let trace3D = {
        type: 'isosurface',
        x: volData.x,
        y: volData.y,
        z: volData.z,
        value: volData.val,
        isomin: isomin,
        isomax: volData.maxVal,
        surface: { show: true, count: 4, fill: 0.65 }, // 4層半透明包覆殼
        caps: {
            x: { show: false }, // 關閉邊界切面顏色防干擾
            y: { show: false },
            z: { show: false }
        },
        colorscale: 'Plasma',
        showscale: false
    };
    
    let axisLimit = volData.maxR;
    
    let layout3D = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#c5c6c7' },
        margin: { l: 0, r: 0, t: 0, b: 0 },
        scene: {
            xaxis: { title: 'X', range: [-axisLimit, axisLimit], backgroundcolor: 'rgba(0,0,0,0)', gridcolor: '#222', showbackground: false},
            yaxis: { title: 'Y', range: [-axisLimit, axisLimit], backgroundcolor: 'rgba(0,0,0,0)', gridcolor: '#222', showbackground: false},
            zaxis: { title: 'Z', range: [-axisLimit, axisLimit], backgroundcolor: 'rgba(0,0,0,0)', gridcolor: '#222', showbackground: false},
            camera: {
                eye: {x: 1.5, y: 1.5, z: 1.2}
            }
        }
    };
    
    Plotly.react('plot-3d', [trace3D], layout3D, {displayModeBar: true});
    
    if (overlay) overlay.style.display = 'none';
    
    // 更新標題
    const vizHeader = document.querySelector('.viz-panel h2');
    if(vizHeader) vizHeader.innerHTML = "三維波函數等值面 (3D Isosurface)";
    const vizCaption = document.querySelector('.viz-caption');
    if(vizCaption) vizCaption.innerHTML = "此圖形可以任意旋轉。我們使用「Isosurface 等機率面」運算法，呈現多層機率外殼互相包覆的立體視覺感，完美還原標準原子的連續軌域型態。";
};

const getFractionStr = (num, den) => {
    if (num === 0) return "0";
    if (den === 1) return `${num}`;
    let gcd = function(a, b) { return b === 0 ? a : gcd(b, a % b); };
    let common = Math.abs(gcd(Math.abs(num), Math.abs(den))); // fix negative gcd
    num /= common; 
    den /= common;
    if (den === 1) return `${num}`;
    if (num < 0) return `-\\frac{${-num}}{${den}}`;
    return `\\frac{${num}}{${den}}`;
};

const getLaguerreStr = (k, alpha) => {
    if (k === 0) return "1";
    if (k === 1) return `(${alpha + 1} - \\rho)`;
    if (k === 2) return `\\left(\\frac{1}{2}\\rho^2 - ${alpha + 2}\\rho + ${((alpha+1)*(alpha+2))/2}\\right)`;
    if (k === 3) return `\\left(-\\frac{1}{6}\\rho^3 + ${getFractionStr(3*(alpha+3), 6)}\\rho^2 - ${getFractionStr(3*(alpha+2)*(alpha+3), 6)}\\rho + ${getFractionStr((alpha+1)*(alpha+2)*(alpha+3), 6)}\\right)`;
    if (k === 4) return `\\left(\\frac{1}{24}\\rho^4 - ${getFractionStr(4*(alpha+4), 24)}\\rho^3 + ${getFractionStr(6*(alpha+3)*(alpha+4), 24)}\\rho^2 - ${getFractionStr(4*(alpha+2)*(alpha+3)*(alpha+4), 24)}\\rho + ${getFractionStr((alpha+1)*(alpha+2)*(alpha+3)*(alpha+4), 24)}\\right)`;
    return `L_{${k}}^{${alpha}}(\\rho)`;
};

const getLegendreStr = (l, m) => {
    let m_abs = Math.abs(m);
    if (l === 0) return "1";
    if (l === 1 && m_abs === 0) return "\\cos\\theta";
    if (l === 1 && m_abs === 1) return "\\sin\\theta";
    if (l === 2 && m_abs === 0) return "\\frac{1}{2}(3\\cos^2\\theta - 1)";
    if (l === 2 && m_abs === 1) return "3\\sin\\theta\\cos\\theta";
    if (l === 2 && m_abs === 2) return "3\\sin^2\\theta";
    if (l === 3 && m_abs === 0) return "\\frac{1}{2}(5\\cos^3\\theta - 3\\cos\\theta)";
    if (l === 3 && m_abs === 1) return "\\frac{3}{2}\\sin\\theta(5\\cos^2\\theta - 1)";
    if (l === 3 && m_abs === 2) return "15\\sin^2\\theta\\cos\\theta";
    if (l === 3 && m_abs === 3) return "15\\sin^3\\theta";
    if (l === 4 && m_abs === 0) return "\\frac{1}{8}(35\\cos^4\\theta - 30\\cos^2\\theta + 3)";
    if (l === 4 && m_abs === 1) return "\\frac{5}{2}\\sin\\theta(7\\cos^3\\theta - 3\\cos\\theta)";
    if (l === 4 && m_abs === 2) return "\\frac{15}{2}\\sin^2\\theta(7\\cos^2\\theta - 1)";
    if (l === 4 && m_abs === 3) return "105\\sin^3\\theta\\cos\\theta";
    if (l === 4 && m_abs === 4) return "105\\sin^4\\theta";
    return `P_{${l}}^{${m_abs}}(\\cos\\theta)`;
};

const getPrefixStr = (n, l, m) => {
    let m_abs = Math.abs(m);
    let phi_div = m === 0 ? 2 : 1;
    let A = 8 * factorial(n - l - 1) * (2 * l + 1) * factorial(l - m_abs);
    let B = 4 * Math.pow(n, 4) * factorial(n + l) * factorial(l + m_abs) * phi_div;
    
    let gcd = function(a, b) { return b === 0 ? a : gcd(b, a % b); };
    let g = gcd(A, B);
    A /= g; B /= g;
    
    let oA = 1, iA = A;
    for(let i=100; i>=2; i--) {
        while(iA % (i*i) === 0) { oA *= i; iA /= (i*i); }
    }
    
    let oB = 1, iB = B;
    for(let i=100; i>=2; i--) {
        while(iB % (i*i) === 0) { oB *= i; iB /= (i*i); }
    }

    let num = "";
    if (oA === 1 && iA === 1) num = "1";
    else {
        if (oA > 1) num += oA.toString();
        if (iA > 1) num += `\\sqrt{${iA}}`;
    }

    let den_outer = oB > 1 ? oB.toString() : "";
    let den_inner = iB > 1 ? `${iB}\\pi a_0^3` : "\\pi a_0^3";
    let den = `${den_outer}\\sqrt{${den_inner}}`;

    return `\\frac{${num}}{${den}}`;
};

const updateDynamicFormula = () => {
    let n = currentN;
    let l = currentL;
    let m = currentM;
    let m_abs = Math.abs(m);

    let prefix = getPrefixStr(n, l, m);
    
    let rho_str = (l === 0) ? "" : (l === 1) ? "\\rho" : `\\rho^{${l}}`;
    let laguerre = getLaguerreStr(n - l - 1, 2 * l + 1);
    let legendre = getLegendreStr(l, m);
    
    let phi_str = "";
    if (m > 0) phi_str = m === 1 ? "\\cos\\phi" : `\\cos(${m}\\phi)`;
    if (m < 0) phi_str = m === -1 ? "\\sin\\phi" : `\\sin(${m_abs}\\phi)`;

    let parts = [prefix];
    if (rho_str) parts.push(rho_str);
    parts.push(`e^{-\\rho/2}`);
    if (laguerre !== "1") parts.push(laguerre);
    if (legendre !== "1") parts.push(legendre);
    if (phi_str) parts.push(phi_str);

    let formulaStr = `\\psi_{${n},${l},${m}}(r, \\theta, \\phi) = ${parts.join(' ')} \\quad \\left( \\text{其中 } \\rho = \\frac{2r}{${n}a_0} \\right)`;

    dynamicFormula.innerHTML = `<p class="math-scale" style="font-size: 1.1em; line-height: 1.4;">\\( ${formulaStr} \\)</p>`;
    
    if(window.MathJax) {
        MathJax.typesetPromise([dynamicFormula]).catch((err) => console.log(err.message));
    }
    
    // 同步更新右上角懸浮狀態窗
    let stateDisplay = document.getElementById('state-display');
    if (stateDisplay) {
        stateDisplay.innerHTML = `狀態: \\( |n, l, m\\rangle = |${n}, ${l}, ${m}\\rangle \\)`;
        if(window.MathJax) {
            MathJax.typesetPromise([stateDisplay]).catch((err) => console.log(err.message));
        }
    }
}

// Listeners
const onStateChange = () => {
    currentN = Number(nNum.value);
    
    // Validation
    currentL = Number(lNum.value);
    if (currentL >= currentN) {
        currentL = currentN - 1;
        lNum.value = currentL;
        lSlider.value = currentL;
    }
    lSlider.max = currentN - 1;
    lNum.max = currentN - 1;
    lHint.innerText = `範圍: 0 ~ ${currentN - 1} (當前 ${0}~${currentN - 1})`;
    
    currentM = Number(mNum.value);
    if (Math.abs(currentM) > currentL) {
        currentM = currentM > 0 ? currentL : -currentL;
        mNum.value = currentM;
        mSlider.value = currentM;
    }
    mSlider.min = -currentL;
    mSlider.max = currentL;
    mNum.min = -currentL;
    mNum.max = currentL;
    mHint.innerText = `範圍: ${-currentL} ~ ${currentL} (當前 ${-currentL}~${currentL})`;

    // 同步數值至右上角懸浮下拉選單
    const oN = document.getElementById('overlay-n');
    const oL = document.getElementById('overlay-l');
    const oM = document.getElementById('overlay-m');
    if (oN) oN.value = currentN;
    if (oL) { oL.max = currentN - 1; oL.value = currentL; }
    if (oM) { oM.min = -currentL; oM.max = currentL; oM.value = currentM; }
    
    updateDynamicFormula();
    updateExpectations();
    update3DPlot(); 
};

document.getElementById('regenerate-btn').addEventListener('click', update3DPlot);

// Sync slider and number inputs
const syncInputs = (e) => {
    const id = e.target.id;
    const val = e.target.value;
    
    const oN = document.getElementById('overlay-n');
    const oL = document.getElementById('overlay-l');
    const oM = document.getElementById('overlay-m');

    if (id.includes('n-') || id === 'overlay-n') {
        nSlider.value = val; nNum.value = val; if(oN) oN.value = val;
    }
    if (id.includes('l-') || id === 'overlay-l') {
        lSlider.value = val; lNum.value = val; if(oL) oL.value = val;
    }
    if (id.includes('m-') || id === 'overlay-m') {
        mSlider.value = val; mNum.value = val; if(oM) oM.value = val;
    }
    debounceStateChange();
}

// Debounced Slider Updates (to avoid freezing browser while dragging)
let debounceTimer;
const debounceStateChange = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(onStateChange, 300);
};

nSlider.addEventListener('input', syncInputs);
nNum.addEventListener('input', syncInputs);
lSlider.addEventListener('input', syncInputs);
lNum.addEventListener('input', syncInputs);
mSlider.addEventListener('input', syncInputs);
mNum.addEventListener('input', syncInputs);

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    const oN = document.getElementById('overlay-n');
    const oL = document.getElementById('overlay-l');
    const oM = document.getElementById('overlay-m');
    if(oN) oN.addEventListener('input', syncInputs);
    if(oL) oL.addEventListener('input', syncInputs);
    if(oM) oM.addEventListener('input', syncInputs);

    onStateChange();
});
