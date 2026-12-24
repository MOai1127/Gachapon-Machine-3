# Golden Lucky Draw｜班級幸運抽獎機

依照提供的畫面與獎品照片製作的純前端抽獎網站，可直接放進 GitHub Pages，不需要安裝套件或啟動後端。

## 功能

- 學生自行選擇 1～26 號，再按下抽獎券；不需要輸入姓名。系統會語音播報「第 X 號同學抽中第 Y 號禮物」。
- 每個學生號碼只能中獎一次；已抽號碼會鎖定。
- 26 份禮物依指定數量隨機抽出：1、2、3、5 號各 4 份；4、6 號各 5 份。
- 抽獎過程有「咖、咖」轉動音效；中獎後有音階慶祝音效、彩帶特效與中文語音播報。
- 中獎禮物會發光，其他禮物會覆蓋半透明黑色遮罩；右側同步更新庫存與中獎紀錄。
- 支援撤銷上一筆、全部重置、音效開關、選擇系統中文語音。
- 中獎紀錄及庫存會儲存在目前瀏覽器的 `localStorage`。
- 桌機、平板、手機皆可使用。

## 更新已經上線的 GitHub 網站

若您已經建立 Repository，請下載本 ZIP、解壓縮，將裡面的 `index.html`、`app.js`、`style.css`、`README.md` 與 `assets/` 內容上傳到原本 Repository 的最外層，覆蓋同名檔案，再按 Commit changes。不要另外建立子資料夾或新 Repository。

## GitHub Pages 部署

1. 解壓縮本專案，將 `index.html`、`style.css`、`app.js`、`assets/` 和 `README.md` 一起上傳到 GitHub Repository 根目錄。即使 `assets/` 意外漏傳，`app.js` 也內含六張獎品圖片備援，可避免獎品圖破圖。
2. 到 Repository 的 **Settings → Pages**。
3. 在 **Build and deployment** 選擇 **Deploy from a branch**。
4. Branch 選 `main`，資料夾選 `/(root)`，按 **Save**。
5. 等待 GitHub Pages 完成部署後，使用 Pages 顯示的網址開啟網站。

## 語音說明

語音播報使用瀏覽器內建的 Web Speech API。語音名稱與可用的中文女聲取決於使用者的作業系統及瀏覽器；可在頁面底部「語音」下拉選擇。若沒有安裝中文女聲，網站會使用系統可用的中文語音。建議使用最新版 Chrome 或 Edge，先按「試聽播報」確認現場音量與語音。

## 資料保存注意

資料只存在目前裝置、目前瀏覽器的本機儲存空間。若改用另一台電腦、另一個瀏覽器或清除網站資料，紀錄不會自動同步。正式抽獎前建議先測試一次，並避免在抽獎中途清除瀏覽器資料。

## 修改獎品名稱或份數

開啟 `app.js`，在檔案前段的 `PRIZES` 陣列修改 `name`、`image` 和 `total`。六個 `total` 的加總應維持 26，學生號碼範圍目前設定為 1～26。
