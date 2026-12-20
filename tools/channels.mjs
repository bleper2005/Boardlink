// Writes the package files for every install channel from a published GitHub release.
//   node tools/channels.mjs 1.1.0
// Needs the GitHub CLI (`gh`) on PATH or in GH. Output: altstore.json and packaging/.
// The Scoop, Homebrew and winget files are then copied to their own repositories
// (see docs/publishing.md).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('usage: node tools/channels.mjs <version>');
  process.exit(1);
}
const repo = 'bleper2005/Boardlink';
const home = `https://github.com/${repo}`;
const gh = process.env.GH || 'gh';
const release = JSON.parse(
  execFileSync(gh, ['api', `repos/${repo}/releases/tags/v${version}`], { encoding: 'utf8', maxBuffer: 1 << 26 }),
);
const date = (release.published_at || release.created_at).slice(0, 10);

function asset(name) {
  const a = release.assets.find((x) => x.name === name);
  if (!a) throw new Error(`release v${version} has no file ${name}`);
  if (!a.digest?.startsWith('sha256:')) throw new Error(`no checksum for ${name}`);
  return { url: a.browser_download_url, sha: a.digest.slice(7), size: a.size };
}
const exe = asset(`Boardlink_${version}_x64-setup.exe`);
const msi = asset(`Boardlink_${version}_x64_en-US.msi`);
const dmg = asset(`Boardlink_${version}_universal.dmg`);
const ipa = asset('Boardlink-unsigned.ipa');
const debX64 = asset(`Boardlink_${version}_amd64.deb`);
const debArm = asset(`Boardlink_${version}_arm64.deb`);

const short = 'Play on chess sites with your electronic chessboard';
const long =
  'Open-source companion app for electronic chessboards (Chessnut, Millennium, DGT and more). ' +
  'Connect the board over Bluetooth or USB and play on chess.com, Lichess or against a built-in ' +
  'engine by moving real pieces.';

function out(path, text) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text.replace(/\r\n/g, '\n'));
  console.log('wrote', path);
}

// ---- AltStore / SideStore source (kept at the repository root so its link never moves)
{
  const path = join(root, 'altstore.json');
  const raw = `https://raw.githubusercontent.com/${repo}/main`;
  const shots = ['1-play', '2-game', '3-puzzle', '4-analysis', '5-board'].map(
    (n) => `${raw}/fastlane/metadata/android/en-US/images/phoneScreenshots/${n}.png`,
  );
  const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
  const versions = (old?.apps?.[0]?.versions ?? []).filter((v) => v.version !== version);
  versions.unshift({
    version,
    buildVersion: version,
    date,
    localizedDescription: `See ${home}/releases/tag/v${version}`,
    downloadURL: ipa.url,
    size: ipa.size,
    minOSVersion: '14.0',
  });
  const source = {
    name: 'Boardlink',
    identifier: 'io.github.bleper2005.boardlink.source',
    subtitle: short,
    description: long,
    iconURL: `${raw}/app-icon.png`,
    website: home,
    tintColor: '#2f6f4f',
    apps: [
      {
        name: 'Boardlink',
        bundleIdentifier: 'io.github.bleper2005.boardlink',
        developerName: 'bleper2005',
        subtitle: short,
        localizedDescription: long,
        iconURL: `${raw}/app-icon.png`,
        tintColor: '#2f6f4f',
        category: 'games',
        screenshots: shots,
        versions,
        appPermissions: {
          entitlements: [],
          privacy: {
            NSBluetoothAlwaysUsageDescription: 'Boardlink uses Bluetooth to talk to your chessboard.',
          },
        },
      },
    ],
    news: [],
  };
  out('altstore.json', JSON.stringify(source, null, 2) + '\n');
}

// ---- Scoop
out(
  'packaging/scoop/boardlink.json',
  JSON.stringify(
    {
      version,
      description: short,
      homepage: home,
      license: 'GPL-3.0-or-later',
      notes: 'Boardlink needs the Microsoft Edge WebView2 Runtime, which Windows 10 and 11 normally have.',
      architecture: { '64bit': { url: `${exe.url}#/dl.7z`, hash: exe.sha } },
      pre_install: 'Remove-Item "$dir\\`$PLUGINSDIR", "$dir\\uninstall.exe" -Recurse -Force -ErrorAction SilentlyContinue',
      bin: 'boardlink.exe',
      shortcuts: [['boardlink.exe', 'Boardlink']],
      checkver: { github: home },
      autoupdate: {
        architecture: {
          '64bit': { url: `${home}/releases/download/v$version/Boardlink_$version_x64-setup.exe#/dl.7z` },
        },
      },
    },
    null,
    4,
  ) + '\n',
);

// ---- Homebrew cask
out(
  'packaging/homebrew/boardlink.rb',
  `cask "boardlink" do
  version "${version}"
  sha256 "${dmg.sha}"

  url "${home}/releases/download/v#{version}/Boardlink_#{version}_universal.dmg"
  name "Boardlink"
  desc "Play on chess sites with an electronic chessboard"
  homepage "${home}"

  livecheck do
    url :url
    strategy :github_latest
  end

  depends_on macos: ">= :catalina"

  app "Boardlink.app"

  zap trash: [
    "~/Library/Application Support/io.github.bleper2005.boardlink",
    "~/Library/Caches/io.github.bleper2005.boardlink",
    "~/Library/WebKit/io.github.bleper2005.boardlink",
  ]

  caveats <<~EOS
    Boardlink is not notarised by Apple. If macOS refuses to open it, run:
      xattr -dr com.apple.quarantine /Applications/Boardlink.app
  EOS
end
`,
);

// ---- winget (three files, as microsoft/winget-pkgs wants them)
{
  const id = 'bleper2005.Boardlink';
  const dir = `packaging/winget/${version}`;
  const schema = '1.28.0';
  const head = (kind) =>
    `# yaml-language-server: $schema=https://aka.ms/winget-manifest.${kind}.${schema}.schema.json\n\n` +
    `PackageIdentifier: ${id}\nPackageVersion: ${version}\n`;
  out(
    `${dir}/${id}.yaml`,
    head('version') + `DefaultLocale: en-US\nManifestType: version\nManifestVersion: ${schema}\n`,
  );
  out(
    `${dir}/${id}.installer.yaml`,
    head('installer') +
      `MinimumOSVersion: 10.0.17763.0
ReleaseDate: ${date}
Installers:
- Architecture: x64
  InstallerType: nullsoft
  Scope: user
  InstallerUrl: ${exe.url}
  InstallerSha256: ${exe.sha.toUpperCase()}
  UpgradeBehavior: install
- Architecture: x64
  InstallerType: wix
  Scope: machine
  InstallerUrl: ${msi.url}
  InstallerSha256: ${msi.sha.toUpperCase()}
  UpgradeBehavior: install
ManifestType: installer
ManifestVersion: ${schema}
`,
  );
  out(
    `${dir}/${id}.locale.en-US.yaml`,
    head('defaultLocale') +
      `PackageLocale: en-US
Publisher: bleper2005
PublisherUrl: https://github.com/bleper2005
PublisherSupportUrl: ${home}/issues
PrivacyUrl: ${home}/blob/main/PRIVACY.md
PackageName: Boardlink
PackageUrl: ${home}
License: GPL-3.0-or-later
LicenseUrl: ${home}/blob/main/LICENSE
ShortDescription: ${short}
Description: ${long}
Tags:
- chess
- chessboard
- chessnut
- dgt
- lichess
- bluetooth
ReleaseNotesUrl: ${home}/releases/tag/v${version}
ManifestType: defaultLocale
ManifestVersion: ${schema}
`,
  );
}

// ---- Arch User Repository (boardlink-bin, repackages the .deb)
out(
  'packaging/aur/PKGBUILD',
  `# Maintainer: bleper2005 <https://github.com/bleper2005>
pkgname=boardlink-bin
pkgver=${version}
pkgrel=1
pkgdesc="${short}"
arch=('x86_64' 'aarch64')
url="${home}"
license=('GPL-3.0-or-later')
depends=('webkit2gtk-4.1' 'gtk3' 'systemd-libs')
optdepends=('bluez: Bluetooth boards')
provides=('boardlink')
conflicts=('boardlink')
source_x86_64=("\${url}/releases/download/v\${pkgver}/Boardlink_\${pkgver}_amd64.deb")
source_aarch64=("\${url}/releases/download/v\${pkgver}/Boardlink_\${pkgver}_arm64.deb")
sha256sums_x86_64=('${debX64.sha}')
sha256sums_aarch64=('${debArm.sha}')

package() {
  bsdtar -xf data.tar.* -C "\${pkgdir}"
}
`,
);
