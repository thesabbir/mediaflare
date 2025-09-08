"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProject = createProject;
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
async function createProject(targetDir, options) {
    const templateDir = path.join(__dirname, '..', 'templates', options.template);
    // Copy template files
    await fs.copy(templateDir, targetDir);
    // Update package.json
    const packageJsonPath = path.join(targetDir, 'package.json');
    const packageJson = await fs.readJson(packageJsonPath);
    packageJson.name = options.projectName;
    packageJson.description = options.description;
    await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
    // Update wrangler.toml
    const wranglerPath = path.join(targetDir, 'wrangler.toml');
    if (await fs.pathExists(wranglerPath)) {
        let wranglerContent = await fs.readFile(wranglerPath, 'utf8');
        wranglerContent = wranglerContent.replace(/name = ".*"/, `name = "${options.projectName}"`);
        await fs.writeFile(wranglerPath, wranglerContent);
    }
    // Update site configuration in index.ts
    const indexPath = path.join(targetDir, 'src', 'index.ts');
    if (await fs.pathExists(indexPath)) {
        let indexContent = await fs.readFile(indexPath, 'utf8');
        indexContent = indexContent.replace(/name: '.*'/, `name: '${options.siteName}'`);
        indexContent = indexContent.replace(/description: '.*'/, `description: '${options.description}'`);
        await fs.writeFile(indexPath, indexContent);
    }
}
__exportStar(require("./templates"), exports);
