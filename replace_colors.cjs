const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src/components/messaging');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.css'));

const regex = /#(4f46e5|6366f1|4338ca|3b82f6|1d4ed8|006BFF)/gi;

files.forEach(file => {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  if (regex.test(content)) {
    content = content.replace(regex, '#EBF3FF');
    fs.writeFileSync(filePath, content);
    console.log(`Updated ${file}`);
  }
});
