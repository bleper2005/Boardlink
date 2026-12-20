cask "boardlink" do
  version "1.1.0"
  sha256 "1c425ca38369482c75dee89b9e146493c62860db2fff9c0f476fe4d0f418dccc"

  url "https://github.com/bleper2005/Boardlink/releases/download/v#{version}/Boardlink_#{version}_universal.dmg"
  name "Boardlink"
  desc "Play on chess sites with an electronic chessboard"
  homepage "https://github.com/bleper2005/Boardlink"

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
