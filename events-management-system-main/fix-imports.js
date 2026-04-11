const fs = require('fs');
const path = require('path');

function fixDir(dir) {
    fs.readdirSync(dir).forEach(f => {
        const fp = path.join(dir, f);
        const st = fs.statSync(fp);
        
        if (st.isDirectory()) {
            fixDir(fp);
        } else if (fp.endsWith('.ts') || fp.endsWith('.tsx')) {
            let c = fs.readFileSync(fp, 'utf8');
            const orig = c;
            
            // Fix relative imports to use @/ alias
            c = c.replace(/from ['"`]\.{2,6}\/lib\//g, "from '@/lib/");
            c = c.replace(/from ['"`]\.{2,6}\/services\//g, "from '@/services/");
            c = c.replace(/from ['"`]\.{2,6}\/components\//g, "from '@/components/");
            c = c.replace(/from ['"`]\.{2,6}\/types\//g, "from '@/types/");
            
            if (c !== orig) {
                fs.writeFileSync(fp, c, 'utf8');
                console.log('✅ Fixed: ' + fp);
            }
        }
    });
}

console.log('🔧 Fixing imports in app/ directory...');
fixDir('app');
console.log('✅ Import fixes complete!');
