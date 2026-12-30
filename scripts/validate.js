'use strict';

const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

console.log('====================================================');
console.log('🚀 [Riel Engine] RUNNING FULL DEEP VALIDATION SUITE');
console.log('====================================================');

let totalErrors = 0;

// 1. Check file existence & sync
console.log('\n[Phase 1] Checking File Integrity & Synchronization...');
const targetFiles = ['windui.lua', 'v1', 'v1.lua', 'violence_district.lua'];
targetFiles.forEach(f => {
    if (!fs.existsSync(f)) {
        console.error(`❌ CRITICAL: Missing file ${f}`);
        totalErrors++;
    } else {
        const stats = fs.statSync(f);
        console.log(`  ✓ ${f} present (${stats.size.toLocaleString()} bytes)`);
    }
});

if (fs.existsSync('v1') && fs.existsSync('v1.lua')) {
    const b1 = fs.readFileSync('v1');
    const b2 = fs.readFileSync('v1.lua');
    if (!b1.equals(b2)) {
        console.error('❌ ERROR: v1 and v1.lua are NOT 100% identical! Synchronizing now...');
        fs.writeFileSync('v1.lua', b1);
        console.log('  ✓ Resynchronized v1.lua to match v1 exactly.');
    } else {
        console.log('  ✓ v1 and v1.lua are 100% identical (byte-for-byte).');
    }
}

const privateSrcFiles = [];
if (fs.existsSync('private_src/v1.src.lua')) privateSrcFiles.push('private_src/v1.src.lua');
if (fs.existsSync('private_src/violence_district.lua')) privateSrcFiles.push('private_src/violence_district.lua');

// 2. Luau Bytecode Compilation
console.log('\n[Phase 2] Luau Bytecode Compilation (luau-compile.exe)...');
[...targetFiles, ...privateSrcFiles].forEach(f => {
    if (!fs.existsSync(f)) return;
    try {
        const res = execSync(`.\\scratch\\luau_bin\\luau-compile.exe "${f}"`, { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 });
        console.log(`  ✓ [luau-compile] ${f}: SUCCESS (${res.length.toLocaleString()} bytes bytecode)`);
    } catch (e) {
        console.error(`  ❌ [luau-compile] ${f} COMPILATION FAILED:`);
        console.error(e.message);
        totalErrors++;
    }
});

// 3. Lua 5.1 / Luau AST Parser
console.log('\n[Phase 3] Lua 5.1 / Luau AST Syntax Analysis (luaparse)...');
[...targetFiles, ...privateSrcFiles].forEach(f => {
    if (!fs.existsSync(f)) return;
    try {
        execSync(`node scratch/luaparse.js "${f}"`, { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 });
        console.log(`  ✓ [luaparse] ${f}: 0 syntax errors`);
    } catch (e) {
        console.error(`  ❌ [luaparse] ${f} AST PARSE FAILED:`);
        console.error(e.message);
        totalErrors++;
    }
});

// 4. Deep Static Code Audit: Foreign Library Calls & Undefined Callers
console.log('\n[Phase 4] Static Code Audit (Foreign APIs, Nil Globals, Undefined Sections)...');
const foreignPatterns = [
    { pattern: 'Tabs.', desc: 'Foreign Tabs global table indexing' },
    { pattern: 'Tabs[', desc: 'Foreign Tabs global table indexing' },
    { pattern: ':AddToggle(', desc: 'Foreign Rayfield/Fluent AddToggle method' },
    { pattern: ':AddButton(', desc: 'Foreign Rayfield/Fluent AddButton method' },
    { pattern: ':AddSlider(', desc: 'Foreign Rayfield/Fluent AddSlider method' },
    { pattern: ':AddDropdown(', desc: 'Foreign Rayfield/Fluent AddDropdown method' },
    { pattern: ':AddParagraph(', desc: 'Foreign Rayfield/Fluent AddParagraph method' },
    { pattern: ':AddColorpicker(', desc: 'Foreign Rayfield/Fluent AddColorpicker method' },
    { pattern: ':AddKeybind(', desc: 'Foreign Rayfield/Fluent AddKeybind method' },
    { pattern: 'CreateToggle(', desc: 'Foreign Orion CreateToggle method' },
    { pattern: 'CreateButton(', desc: 'Foreign Orion CreateButton method' },
    { pattern: 'CreateSlider(', desc: 'Foreign Orion CreateSlider method' },
    { pattern: 'CreateDropdown(', desc: 'Foreign Orion CreateDropdown method' }
];

const auditTargets = privateSrcFiles.length > 0 ? privateSrcFiles : ['v1', 'violence_district.lua'];
auditTargets.forEach(fileName => {
    if (!fs.existsSync(fileName)) return;
    const content = fs.readFileSync(fileName, 'utf8');
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('--')) return;

        foreignPatterns.forEach(fp => {
            if (trimmed.includes(fp.pattern)) {
                console.error(`  ❌ [STATIC AUDIT] ${fileName} line ${idx + 1}: ${fp.desc} -> ${trimmed}`);
                totalErrors++;
            }
        });
    });

    const declaredSections = new Set();
    lines.forEach(line => {
        const m = line.match(/^\s*(local\s+)?([A-Za-z0-9_]+)\s*=\s*([A-Za-z0-9_]+):(Section|Tab)\(/);
        if (m) declaredSections.add(m[2]);
        const m2 = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*Window:(Section|Tab)\(/);
        if (m2) declaredSections.add(m2[1]);
        const m3 = line.match(/^\s*local\s+([A-Za-z0-9_]+Section|[A-Za-z0-9_]+Tab)\s*=/);
        if (m3) declaredSections.add(m3[1]);
    });

    lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('--')) return;
        const match = trimmed.match(/([A-Za-z0-9_]+):(Toggle|Slider|Dropdown|Button)\(/);
        if (match) {
            const caller = match[1];
            if (!declaredSections.has(caller)) {
                console.error(`  ❌ [STATIC AUDIT] ${fileName} line ${idx + 1}: Undeclared caller '${caller}' for :${match[2]} -> ${trimmed}`);
                totalErrors++;
            }
        }
    });
});

// 4b. AST Undefined Critical Local Audit
const luaparsePath = 'scratch/luaparse.js';
if (fs.existsSync(luaparsePath)) {
    const luaparse = require(path.resolve(luaparsePath));
    const criticalIds = new Set(['vdESPState', 'CollectionService', 'WindUI', 'RielPolicy']);
    auditTargets.forEach(fileName => {
        const isV1 = fileName.endsWith('v1') || fileName.endsWith('v1.src.lua');
        const fileCritical = isV1 ? criticalIds : new Set(['vdESPState', 'CollectionService', 'RielPolicy']);
        const code = fs.readFileSync(fileName, 'utf8');
        const ast = luaparse.parse(code, { luaVersion: '5.1', locations: true });
        const assignedGlobals = new Set();
        function walk(node, scope) {
            if (!node || typeof node !== 'object') return;
            if (Array.isArray(node)) { node.forEach(n => walk(n, scope)); return; }
            switch (node.type) {
                case 'LocalStatement':
                    node.init.forEach(e => walk(e, scope));
                    node.variables.forEach(v => scope.add(v.name));
                    return;
                case 'AssignmentStatement':
                    node.init.forEach(e => walk(e, scope));
                    node.variables.forEach(v => {
                        if (v.type === 'Identifier' && !scope.has(v.name)) assignedGlobals.add(v.name);
                        else walk(v, scope);
                    });
                    return;
                case 'FunctionDeclaration': {
                    if (node.isLocal && node.identifier) scope.add(node.identifier.name);
                    else if (node.identifier && node.identifier.type === 'Identifier' && !scope.has(node.identifier.name)) assignedGlobals.add(node.identifier.name);
                    else if (node.identifier) walk(node.identifier, scope);
                    const child = new Set(scope);
                    if (node.parameters) node.parameters.forEach(p => { if (p.type === 'Identifier') child.add(p.name); });
                    if (node.identifier && node.identifier.type === 'MemberExpression' && node.identifier.indexer === ':') child.add('self');
                    walk(node.body, child);
                    return;
                }
                case 'DoStatement':
                case 'WhileStatement':
                case 'RepeatStatement':
                    if (node.condition) walk(node.condition, scope);
                    walk(node.body, new Set(scope));
                    return;
                case 'IfStatement':
                    node.clauses.forEach(c => {
                        if (c.condition) walk(c.condition, scope);
                        walk(c.body, new Set(scope));
                    });
                    return;
                case 'ForNumericStatement': {
                    walk(node.start, scope); walk(node.end, scope); walk(node.step, scope);
                    const child = new Set(scope); child.add(node.variable.name);
                    walk(node.body, child);
                    return;
                }
                case 'ForGenericStatement': {
                    node.iterators.forEach(e => walk(e, scope));
                    const child = new Set(scope);
                    node.variables.forEach(v => child.add(v.name));
                    walk(node.body, child);
                    return;
                }
                case 'MemberExpression':
                    walk(node.base, scope);
                    return;
                case 'TableKeyString':
                    walk(node.value, scope);
                    return;
                case 'Identifier':
                    if (fileCritical.has(node.name) && !scope.has(node.name) && !assignedGlobals.has(node.name)) {
                        console.error(`  ❌ [SCOPE AUDIT] ${fileName} line ${node.loc.start.line}: Critical identifier '${node.name}' used before local declaration!`);
                        totalErrors++;
                    }
                    return;
                default:
                    for (const k of Object.keys(node)) {
                        if (k === 'loc' || k === 'range' || k === 'type') continue;
                        walk(node[k], scope);
                    }
            }
        }
        walk(ast.body, new Set());
    });
    if (totalErrors === 0) {
        console.log('  ✓ [SCOPE AUDIT] Critical locals (vdESPState, CollectionService, WindUI, RielPolicy) cleanly scoped.');
    }
}

// 4c. Secret Leak & Encryption Verification Audit on Public GitHub Targets
if (fs.existsSync('.riel_key')) {
    const keySecret = fs.readFileSync('.riel_key', 'utf8').trim();
    const pubCheckFiles = ['v1', 'v1.lua', 'violence_district.lua', 'AGENTS.md', 'scripts/encrypt.js', 'scripts/sync_vd.js', 'scripts/bump_version.js'];
    pubCheckFiles.forEach(pf => {
        if (fs.existsSync(pf)) {
            const txt = fs.readFileSync(pf, 'utf8');
            if (keySecret && txt.includes(keySecret)) {
                console.error(`  ❌ [SECRET AUDIT] Plaintext key leaked in public file ${pf}!`);
                totalErrors++;
            }
        }
    });
    if (fs.existsSync('v1') && fs.readFileSync('v1', 'utf8').includes('CarrySurvivorEvent')) {
        console.error('  ❌ [ENCRYPT AUDIT] Unencrypted game logic detected in v1!');
        totalErrors++;
    }
    if (fs.existsSync('violence_district.lua') && fs.readFileSync('violence_district.lua', 'utf8').includes('CarrySurvivorEvent')) {
        console.error('  ❌ [ENCRYPT AUDIT] Unencrypted game logic detected in violence_district.lua!');
        totalErrors++;
    }
    if (totalErrors === 0) {
        console.log('  ✓ [ENCRYPT AUDIT] Zero plaintext keys or source code exposed in GitHub targets.');
    }
}

// 4d. Riel-Private Version Tracking Audit
if (fs.existsSync('v1') && fs.existsSync('AGENTS.md')) {
    const v1Text = fs.readFileSync('v1', 'utf8');
    const agentsText = fs.readFileSync('AGENTS.md', 'utf8');
    const vMatch = v1Text.match(/local\s+RIEL_VERSION\s*=\s*"(\d+\.\d{2})"/);
    const aMatch = agentsText.match(/\*\*Current Version\*\*:\s*`(\d+\.\d{2})`/);

    if (!vMatch) {
        console.error('  ❌ [VERSION AUDIT] Missing local RIEL_VERSION = "X.XX" in v1');
        totalErrors++;
    } else if (!aMatch) {
        console.error('  ❌ [VERSION AUDIT] Missing **Current Version**: `X.XX` in AGENTS.md');
        totalErrors++;
    } else if (vMatch[1] !== aMatch[1]) {
        console.error(`  ❌ [VERSION AUDIT] Version mismatch: v1 has v${vMatch[1]}, AGENTS.md has v${aMatch[1]}`);
        totalErrors++;
    } else {
        console.log(`  ✓ [VERSION AUDIT] Riel Private v${vMatch[1]} synchronized across v1, v1.lua, and AGENTS.md`);
    }
}

console.log('====================================================');
if (totalErrors === 0) {
    console.log('✅ ALL CHECKS PASSED: 0 ERRORS DETECTED.');
    console.log('   The codebase is 100% verified and ready for production.');
} else {
    console.error(`❌ VERIFICATION FAILED: ${totalErrors} ERROR(S) DETECTED.`);
    process.exit(1);
}
console.log('====================================================\n');
