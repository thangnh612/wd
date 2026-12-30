# Thiệp cưới Hong Thang & Phuong Chi

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) dựng theo thiết kế Canva "CHITHANG_THIEP ONLINE" (5 trang, khổ 1366px). Tiệc cưới 14.03.2027 tại Tây Ninh.

## Chạy thử trên máy

```powershell
# chạy trong thư mục gốc của repo
python -m http.server 5173
```

Mở http://localhost:5173. Thêm hash ở bảng dưới vào cuối URL để mở thẳng một màn, bỏ qua bìa.

## Các màn

Tất cả nằm trong một `index.html`. Đổi màn bằng hash nên nhạc không ngắt và `?to=` không mất.

| Hash | Màn |
|---|---|
| (không có) | Cảnh mở đầu, rồi tới bìa phong bì |
| `#trang-chinh`, `#noi-dung` | Trang chính |
| `#buoi-tiec` | Save the date, timeline, dress code, xác nhận tham dự, lời chúc |
| `#chuyen-tinh` | Our Love Story (trái tim 21 ảnh) |
| `#album` | Album 20 ảnh, chia hai chương |

Cụm phong bì có 3 liên kết ở cuối trang là một khối dùng chung cho cả 4 màn. Hình trong cụm là bộ sticker `stk-*.webp`:

- Viền trắng và bóng vẽ sẵn trong hình (ba khung ảnh chỉ có bóng). Mỗi hình lớn có lề trống 48px mỗi phía để chứa phần này; class `.stk` nới hình ra đúng phần lề.
- `--x`, `--y`, `--w` và vùng bấm trong `css/style.css` tính theo hình chưa có lề. Đổi hình thì sửa `--pf` = 48 / bề ngang hình chưa có lề.
- Bóng khi rê chuột (`img.sh`) vẫn dùng `env-card`, `card-pink`, `card-green` không có viền. Hoa trang trí ở các màn dùng `lily`, `orchid`, `bouquet` cũng không viền.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ nội dung |
| `css/style.css` | Bố cục, font, hiệu ứng |
| `js/config.js` | **Ngày cưới**, **link chỉ đường và sự kiện lịch**, **URL nhận form**, nhạc, bật/tắt cảnh mở đầu, hiệu ứng mở đầu các màn, tên khách và lời chúc: chỉnh ở đây |
| `js/main.js` | Mở thiệp, chuyển màn, nhạc, đếm ngược, xem ảnh lớn, gửi form |
| `js/intro.js` | Cảnh mở đầu "cổng hoa": hai chú mèo, rèm, tranh, chữ TC, tên |
| `js/entrance.js` | Hiệu ứng mở đầu của 4 màn bên trong |
| `js/dolls.js` | Hai búp bê ở góc trái dưới: tư thế, động tác, lúc nào ló đầu hoặc ẩn |
| `js/guest.js` | Đọc tên khách từ `?to=` trong link |
| `js/calendar.js` | Nội dung cho nút "Thêm vào lịch": file `.ics` và link Google Calendar |
| `scripts/make-ics.js` | Ghi lại `assets/thiep-cuoi.ics` theo `js/config.js` |
| `tests/` | Test cho `js/guest.js`, `js/calendar.js` và `apps-script/Code.gs` (`node --test tests/`) |
| `assets/img/` | Ảnh web đã nén. `*-s.webp`: cỡ nhỏ cho điện thoại; `*-l.webp`: cỡ lớn, chỉ tải khi khách bấm xem ảnh; `album-*-m.webp`, `album-*-x.webp`: cỡ cho ô ảnh lớn của Album trên màn nét cao |
| `apps-script/` | Script Google Sheets nhận form và hướng dẫn cài |
| `resources/` | Ảnh gốc và file thiết kế, chỉ để trên máy, không đưa lên git hay web |

## Bố cục theo thiết bị

`--u` trong CSS là 1px của khổ Canva 1366px, co giãn theo bề ngang và ngừng phóng to từ 1640px.

| Màn hình | Bố cục |
|---|---|
| > 700px | Theo thiết kế Canva |
| ≤ 700px | Cụm phong bì xếp dọc, hoa và bàn tiệc nằm dưới timeline, album: một ảnh rộng rồi một cặp ảnh nhỏ, lặp lại |
| Màn hình dọc | Bìa dùng ảnh cắt riêng (`cover-p.webp`): thấy núi, tháp và bùng binh (dời về dưới núi, thu còn 80%), phong bì nằm ở phần trời |

## Cây lá quanh phong bì

Khối `.garden` trong `#cover` (`index.html`), nằm dưới `.cover-stage` và không nhận chạm. Chuyển động viết bằng CSS nên vẫn chạy khi tắt cảnh mở đầu, bấm "Bỏ qua" hoặc Back về bìa.

- `.g` giữ vị trí và cỡ, ảnh bên trong đung đưa (`--a` góc, `--d` thời gian, `--dl` lệch nhịp). Cỡ tính theo `--q`. Cánh hoa rơi: `.fall`. Thêm hoặc bớt cành thì sửa dãy độ trễ trượt vào trong `js/intro.js` (`slides`).
- Có tên khách thì `#cover` có class `has-guest`, tên dài hơn 14 ký tự thêm `has-long`: cây lá lùi ra để không chạm chữ. Đổi vị trí cây thì xem lại với tên dài ở điện thoại.
- `tree-a`, `tree-b`, `sprig-*` tách từ tranh Tây Ninh của bìa (bản lớn trong PDF Canva) rồi nhuộm màu và ghép lại; `raceme`, `blossom` vẽ riêng. Điện thoại tải bản `-s`, tổng khoảng 200KB.
- Mở bằng hash thì không tải các ảnh này. Khi có cảnh mở đầu, ảnh chỉ tải sau khi cảnh đã đủ ảnh của nó.
- Dừng khi thẻ bị ẩn (`.still`) hoặc rời bìa; bật "giảm chuyển động" thì đứng yên.

## Tranh bìa và đoạn giới thiệu núi, bùng binh

Tranh bìa là nền của `.cover-art`, độ nhạt là `opacity` của nó; `js/intro.js` đọc lại số này để cảnh kết thúc đúng độ nhạt đó.

Khi rèm mở, `js/intro.js` đặt thêm nhóm `.in-top` lên tranh: lớp sương trắng làm nhạt phần còn lại, núi `.in-hill` (`hill.webp`) và bùng binh `.in-isle` (`isle.webp`), tách từ chính tranh nền rồi nhuộm đậm. Tới giây `REST` hai lớp về đúng cỡ, rồi cả nhóm tan một lần, trả lại màu tranh gốc trước khi vẽ chữ TC. Màn phong bì không có hai lớp này; tắt cảnh, mở bằng hash hay giảm chuyển động thì không tải ảnh của chúng.

- Trong `.in-map`, 1em = 100px của `cover.webp` (1672×941). `.in-sky` cắt theo đường mái nhà để núi luôn nằm sau nhà.
- Đổi tranh nền thì phải tách lại hai lớp, sửa vị trí `.in-hill img`, `.in-isle` và các đường cắt `.in-sky`, `.in-erase`, `.in-sun.rest`.

## Cảnh mở đầu

Tắt hẳn: `showIntro: false` trong `js/config.js`. Khi đó trang mở thẳng vào bìa phong bì.

Giây tính từ lúc mèo bắt đầu kéo rèm:

| Giây | Diễn biến |
|---|---|
| trước 0 | Rèm khép, hai chú mèo nắm mép rèm, nhìn nhau và gật đầu (khoảng 0,9 giây sau khi ảnh tải xong) |
| 0 – 2,3 | Mèo lùi ra hai bên, kéo rèm theo; núi nhô lên sau dãy nhà, rồi bùng binh đậm lên và tiến ra trước; mây, chim, cáp treo, xe hoa chuyển động |
| 2,3 – 3,55 | Mèo quay ra khách, cúi chào, một tay đặt trước ngực; viền ren, hoa lan, hoa ly lớp sau hiện ra; từ giây 3 núi và bùng binh thu về đúng cỡ |
| 3,55 – 4,3 | Hai mèo bước ra khỏi mép màn hình phía mình; hoa ly lớp trước nở vào chỗ trống; núi và bùng binh về màu tranh gốc, cả tranh nhạt bớt |
| 4,3 – 6,3 | Chữ TC được vẽ dần (mèo đã khuất hẳn) |
| 6,2 – 8,4 | Tên hai bạn và ngày cưới |
| 8,35 – 9,7 | Hoa lui đi, cây lá trượt vào từ các góc cùng lúc phong bì hiện ra |
| 9,7 – 10 | Bìa đã hiện đủ nhưng chưa nhận chạm, để cú chạm "bỏ qua" muộn không mở luôn thiệp (`GUARD`) |

- Chạm, Enter, Space, Esc hoặc nút "Bỏ qua" để vào bìa ngay. Mở bằng hash, bấm Back về bìa, hoặc bật "giảm chuyển động" thì không có cảnh.
- Quá 3 giây mà ảnh chưa tải xong, hoặc có ảnh lỗi, thì vào thẳng bìa.
- Đoạn script đầu `index.html` gắn class `intro` lên `<html>`; `js/intro.js` dựng cảnh trong `#cover` rồi gỡ hết khi xong.
- Sửa nhịp: đổi số giây trong các lệnh `track()` của `js/intro.js`; tổng thời gian là `END`, thời gian kéo rèm là `PULL`, lúc mèo chào, bước đi và khuất hẳn là `BOW`, `EXIT`, `GONE`.
- Tay mèo khớp mép rèm vì cả hai cùng tính từ `pullAt()`. Muốn đổi cách kéo thì sửa hàm này, đừng sửa riêng rèm hoặc mèo.
- Đổi tranh bìa thì phải sửa thêm toạ độ dây cáp (`ROPE`), xe hoa (`CAR`), quầng nắng `.in-sun` và vùng cắt `.in-lane`: chúng tính theo px của `cover.webp`.
- Mèo, rèm, mây, chim, cáp treo, xe hoa, bướm, cánh hoa là SVG vẽ riêng cho thiệp. Chữ TC vẽ lại theo logo: T và C là hai hình riêng, mỗi hình một mặt nạ, các nét bút chung một nhịp `stroke-dashoffset` (`monogram()`, `PEN`). Nền rèm, hoa ly, hoa lan dùng ảnh có sẵn.

## Nền và hoa trang trí của bốn màn bên trong

| Màn | Nền | Nền sau cụm phong bì | Hoa trang trí |
|---|---|---|---|
| Trang chính | `nen-xanh`, dùng chung cho máy tính và điện thoại | nối tiếp nền trên | Hai cành `sprig-green` sau khung tên |
| Buổi tiệc | `nen-tulip`, chữ nằm trên tấm thiệp; từ lịch tiệc trở xuống là nền giấy `bg-paper` | nền giấy `bg-paper` | `bouquet` cạnh bàn tiệc (chỉ máy tính) |
| Our Love Story | `bg-floral` phủ lớp kem | nối tiếp nền trên | `raceme` ở hai góc trên, `blossom` quanh trái tim, `lily` ở góc khung thư, `orchid` hai bên khung (chỉ máy tính) |
| Album | `nen-hoa-hong` cho phần đầu và chương 1, `nen-bo-hoa` cho chương 2 | nối tiếp `nen-bo-hoa` của chương 2 | Ở mép ảnh lớn: `bouquet` (02), `orchid` (11), `lily` (17, 20), `sprig-green` sau khung (20) |

- Hoa trang trí là các thẻ `<i class="d-*">`, ảnh và vị trí nằm ở nhóm `.d-*` trong `css/style.css`. Tất cả đứng yên, không nhận chạm, nằm sau nội dung; riêng `.d-lily` nằm trên góc khung thư và `.d-a02`, `.d-a11`, `.d-a17`, `.d-a20` nằm trên mép ảnh Album.
- Ảnh đều là nền CSS nên chỉ tải khi mở màn chứa nó. Đổi sang thẻ `<img>` thì phải có `loading="lazy"`, nếu không ảnh sẽ tải ngay từ cảnh mở đầu.
- Nền xanh của Trang chính đang dùng thử. Đổi về Hồng rải: ở quy tắc `#content[data-at="trang-chinh"]` đầu tiên trong `css/style.css`, thay `nen-xanh.webp` bằng `nen-hong.webp` và màu lót `#d6e2e8` bằng `#fdf9f1`. Cỡ và vị trí giữ nguyên. Vì vậy `nen-hong.webp` vẫn nằm trong dự án dù chưa chỗ nào dùng.
- `nen-xanh`, `nen-hong` và `bg-floral` lặp liền cả hai chiều. `nen-hoa-hong` và `nen-bo-hoa` chỉ lặp liền theo chiều dọc, nên `--chintz` phải luôn rộng ít nhất bằng trang, kể cả trên 1640px.
- Phần đầu Album và chương 1 nằm chung trong `.roses` để nền chạy liền. Đừng đặt nền riêng cho từng phần.
- Nền chạy liền xuống cụm phong bì vì nằm ở khối bọc chung `#content`, đổi theo `data-at` (tên màn, `js/main.js` gắn khi đổi màn). Đừng đặt nền riêng cho `.home`, `.love`, `.chap-2` hay `.cluster`, hoa văn sẽ lệch ở chỗ giáp.
- Album: `#content` là lưới, `.bouquets` trải từ chương 2 (hàng 3) tới hết cụm phong bì (hàng 4). Thêm phần mới vào màn này thì sửa số hàng theo.
- Tấm thiệp Save the date là `.save::before` và `.save::after`, tự cao theo chữ nên tên khách dài vẫn nằm gọn.
- Buổi tiệc: hoa tulip nối sang giấy bằng viền ren vòng cung (lớp nền đầu tiên của `.save`). `.info`, `.rsvp-sec` và `.cluster` mỗi phần trải `bg-paper` riêng, chỗ giáp có dải chuyển 90px về `#f1efe9`; đổi màu giấy thì sửa cả các dải này. Chân gạch hoa mờ dần bằng `--fade` trong nền của `.tiles`, đừng dùng `mask` vì sẽ cắt mất hai chú mèo.
- Điện thoại (≤ 700px) tải bản `-s` của các nền `nen-*`.

## Hiệu ứng mở đầu của bốn màn

Tắt hẳn: `showEntrance: false` trong `js/config.js`.

| Màn | Phần tử | Chuyển động | Bắt đầu, kéo dài |
|---|---|---|---|
| Trang chính | Khung tên | Hiện dần | 0s, 0,45s |
| | Hai cành lá | Vươn từ sau khung tên ra ngoài, lắc nhẹ | 0,15s, 1,3s |
| | Lá thư | Trượt lên từ dưới, hiện dần | 0,2s, 0,85s |
| Buổi tiệc | Tấm thiệp | Mở ngang từ giữa ra hai bên | 0,1s, 0,8s |
| | Chữ trên thiệp | Hiện dần | 0,45s, 0,45s |
| Our Love Story | Tiêu đề và ảnh | Hiện dần | 0s, 0,45s |
| | Rèm hoa | Thả từ mép trên, đung đưa rồi đứng yên; mỗi nhánh trễ 0,09s từ mép ngoài vào giữa | 0,1s, 2,6s |
| Album | Nhãn "Album" | Hiện dần, hơi phóng to | 0s, 0,55s |
| | Ảnh đầu tiên | Nhạt màu rồi rõ dần | 0,15s, 1,5s |
| | Ảnh còn lại trong khung nhìn | Hiện dần | 0s, 0,45s |

- Chỉnh nhịp: bảng `PLAN` trong `js/entrance.js` (bắt đầu, kéo dài, đường cong); khung hình nằm ngay phía trên bảng đó.
- Mỗi màn chạy một lần trong một lượt xem; tải lại trang thì tính là lượt mới. Quay lại màn đã xem, hoặc bật "giảm chuyển động" thì hiện ngay.
- Trạng thái ẩn chỉ nằm trong animation, không nằm trong CSS, nên animation xong hoặc bị huỷ là phần tử về đúng hình tĩnh. Đừng thêm `opacity: 0` vào CSS cho các phần này.
- Khung tên, cành lá, rèm hoa và ảnh đầu Album chờ ảnh tải xong, tối đa 1,2 giây (`IMG_WAIT`). Quá 5,5 giây (`LIMIT`), khách chuyển màn hoặc chuyển tab thì về thẳng trạng thái cuối.
- Cành lá nằm trong `.d-fan` để vươn ra từ tâm khung tên mà không đụng vào `transform` đang giữ vị trí.
- Búp bê ở Buổi tiệc và Album chờ sự kiện `wd:entered` rồi mới ló ra.

## Ba nút trong thiệp mời

Nằm ở màn Buổi tiệc, cấu hình trong mục `event` của `js/config.js`.

| Nút | Làm gì | Chỉnh ở |
|---|---|---|
| Chỉ đường | Mở Google Maps ở tab mới | `mapUrl` (để trống thì ẩn nút) |
| Thêm vào lịch | iPhone, iPad, Mac: mở `assets/thiep-cuoi.ics`. Máy khác: mở Google Calendar đã điền sẵn | `title`, `start`, `place` |
| Xác nhận tham dự | Cuộn tới form, không đổi hash | |

- Đổi `title`, `start` hoặc `place` thì chạy `node scripts/make-ics.js` để ghi lại file `.ics`. Quên chạy thì `node --test tests/` báo lỗi.
- Sự kiện chỉ có giờ bắt đầu. Google Calendar bắt buộc có mốc kết thúc nên link để mốc này bằng mốc bắt đầu.
- `start` phải có đuôi `+07:00`. Giờ được đổi sang UTC nên điện thoại để múi giờ khác vẫn đúng thời điểm.
- `.ics` là file thật, không tạo bằng blob, vì trình duyệt trong ứng dụng chat có thể không tải được blob.

## Album

| Phần | Ảnh (`album-NN`) | Bố cục trên máy tính |
|---|---|---|
| Mở đầu | 01 | Ảnh ngang |
| Chương 1 (áo dài) | 02–10 | 02 lớn bên trái cạnh 03, 04 · hàng 05–07 · 08 ngang cạnh 09, 10 |
| Dải nghỉ | | Thang & Chi · 14.03.2027 |
| Chương 2 (váy cưới) | 11–19 | 11 lớn bên phải cạnh 12, 13 · hàng 14–16 · 17 lớn bên phải cạnh 18, 19 |
| Ảnh kết | 20 | Ảnh ngang |

- Mỗi cụm `.trio` trong `index.html` có đúng 3 ảnh; ảnh đầu là ảnh rộng trên điện thoại. Xem ảnh lớn đi theo thứ tự nhìn thấy trên trang, qua cả hai chương.
- Bề rộng các cỡ: ô thường `-s` 400, không hậu tố 720, `-m` 1120, `-x` 1600. Ảnh ngang 08, 20: 640, 1120, `-x` 1600; ảnh 01: 800, 1400, `-x` 2400. `-l` là ảnh đủ khung, cạnh dài 1600.
- Kiểu sổ ảnh: ảnh thường có viền trắng (`border` của `.shot`), ảnh trong `.lace` giữ khung ren. Hai hàng `.t-row` là ảnh dán nghiêng: góc là `--r`, độ thấp là `--dy`, băng giấy là `::before`.
- Băng giấy nằm ngoài mép nên `.shot` trong `.t-row` không cắt phần thừa; ảnh phải nằm trong `<span class="cut">` để lúc rê chuột vẫn phóng to bên trong viền trắng. Thêm ảnh vào hàng này thì giữ thẻ đó.
- Ảnh cầu thang (05) canh theo đáy để không cắt đuôi váy.
- Hai chương không có tiêu đề trên trang, chỉ phân biệt bằng nền hoa và dải nghỉ. Tên cho trình đọc màn hình nằm ở `aria-label` của `.chap-1`, `.chap-2`.

## Form xác nhận tham dự

- Ô "Số lượng người tham dự" chỉ mở khi khách chọn "Tất nhiên tôi sẽ tham dự". Lúc đóng, phím Tab và trình đọc màn hình bỏ qua ô này.
- Đổi sang "Rất tiếc" thì ô thu lại, số đã nhập bị xoá, Google Sheet nhận số người là 0.
- Đóng mở bằng class `.open` của `.count` trong `css/style.css`; `syncCount()` trong `js/main.js` đặt class này theo lựa chọn hiện tại. Gửi thành công thì form được xoá trắng nên ô đóng lại.

## Form lời chúc

Đang tắt (`showWishes: false`). Chỉ bật sau khi triển khai bản `Code.gs` mới, xem `apps-script/README.md`. Với bản cũ, lời chúc bị mất mà khách vẫn thấy báo thành công.

## Link riêng cho từng khách

> Bật/tắt bằng `showGuestName` trong `js/config.js` (`true` = hiện tên, `false` = tắt).

Thêm `?to=<tên khách>` vào link thì tên hiện ở:
- trang bìa, dạng "Kính gửi …", phía trên phong bì
- trên đường kẻ đứt sau "Trân trọng kính mời:"
- ô họ tên của form xác nhận và form lời chúc (điền sẵn)

Link không có `?to=` (hoặc `showGuestName: false`) thì dòng "Trân trọng kính mời:" ghi "Bạn cùng người thương", chữ này nằm ở `#inviteGuest` trong `index.html`. Bìa, hai ô họ tên và lời chào của búp bê giữ nguyên như khi không có tên.

Tạo link hàng loạt bằng Google Sheet:

| | A | B |
|---|---|---|
| 1 | Tên khách | Link |
| 2 | Anh Minh & gia đình | `="https://wd.tc626.workers.dev/?to="&ENCODEURL(A2)` |

Kéo công thức ở cột B xuống cho các dòng tiếp theo.

Lưu ý:
- Tên tối đa 60 ký tự. Phần dư sẽ bị cắt, kể cả cắt giữa một từ, nên hãy viết tên ngắn gọn.
- Đổi domain thì sửa phần `https://wd.tc626.workers.dev/` trong công thức.
- Ảnh xem trước khi gửi qua Zalo/Facebook giống nhau cho mọi link. Tên chỉ hiện khi khách mở thiệp.
- Test của hàm đọc tên: `node --test tests/` (cần Node 16.17 trở lên).

## Búp bê cô dâu, chú rể

Tắt hẳn: `showDolls: false` trong `js/config.js`.

| Lúc nào | Búp bê làm gì |
|---|---|
| Vừa mở phong bì | Ló lên, vẫy tay, bóng thoại "Chào <tên khách>!" hoặc "Chào bạn!" |
| Vào Thông tin buổi tiệc | Chú rể chỉ tay, cô dâu nhìn theo và gật, "Hẹn bạn 14.03 nhé!" (ngày lấy từ `weddingDate`) |
| Vào Our Love Story | Nghiêng đầu vào nhau, trái tim bay |
| Vào Album | Tạo dáng, đèn flash nháy một lần, "Cười lên nào!" |
| Con trỏ trong ô chữ hoặc ô số của form | Hai tay che mắt (`hide`), 7 – 10 giây một búp bê hé một mắt, thay phiên. Lần đầu có bóng thoại "Chúng mình không nhìn đâu!". Rời ô 250ms thì bỏ tay |
| Chọn "Tất nhiên tôi sẽ tham dự" | Nhún lên, cười to, giơ tay, ba trái tim (`happy`) |
| Chọn "Rất tiếc, tôi không thể tham dự" | Mắt mở to, miệng chữ "o", áp tay lên má rồi mỉm cười (`wow`) |
| Gửi form xong | Tham dự: nhảy và tung hoa. Không tham dự: cúi chào cảm ơn. Gửi lỗi: không làm gì |
| Khách chạm vào | Mỗi lần một động tác, lần lượt: hôn gió, xoay một vòng (`dance`), tung bó hoa (`toss`), thơm má (`cheek`), rồi quay lại từ đầu. Đang diễn thì bỏ qua lần chạm tiếp |
| Đứng nghỉ, nhạc đang phát | Lắc lư, nốt nhạc bay (`music`). Diễn một lượt rồi nghỉ 15 – 20 giây; nhạc dừng thì dừng |
| Đứng nghỉ | Nhìn nhau cười (`look`), cách nhau 20 – 30 giây |
| Khách để yên 60 giây | Gục đầu vào nhau ngủ (`doze`) tới khi khách chạm, cuộn, gõ phím hoặc rê chuột, rồi giật mình tỉnh dậy. Chạm lúc đang ngủ chỉ đánh thức |

- Ba động tác nghỉ (`music`, `look`, `doze`) chỉ chạy khi búp bê đang đứng cả người, không tự trồi lên từ tư thế ló đầu. Mọi động tác khác đều cắt ngang được. Trên điện thoại búp bê thường chỉ ló đầu, nên ít thấy ba động tác này.
- `hide`, `happy`, `wow` chỉ có trên máy tính (trên 700px) và không giữ búp bê đứng lại: che form thì vẫn ló đầu hoặc lặn xuống. Đang ló đầu thì che mắt nhưng không hé.
- Gửi xong, gửi lỗi hoặc thiếu ô thì búp bê không che mắt dù con trỏ còn trong ô, tới khi khách bấm vào ô hoặc gõ tiếp.
- Bóng thoại lúc che mắt hiện một lần mỗi lần mở trang, có `aria-hidden` để trình đọc màn hình không đọc chen lúc khách đang gõ. Nếu đang che đúng ô khách gõ thì chờ lần che mắt sau.
- Số khuỷu lớn hơn 180 trong `SHY` và `wow` là cố ý. Đổi về góc tương đương nhỏ hơn thì tay chú rể quét ngang người cô dâu.
- Bật "giảm chuyển động": không có động tác nghỉ; chạm vào chỉ hiện bóng thoại; che mắt thì đổi thẳng tư thế, không hé, không bóng thoại; chọn tham dự thì chỉ đổi nét mặt 2 giây.
- Chỉnh nhịp trong `js/dolls.js`: tư thế và mốc thời gian ở bảng `MOVES`, đường bay của bó hoa ở `TOSS` (đổi tư thế tung thì phải đo lại `x`, `y`), thứ tự khi chạm ở `TAPS`, khoảng nghỉ ở `IDLE`, `IDLE_GAP`, `DOZE_AFTER`, nhịp che mắt ở `LOWER_AFTER`, `PEEP`.
- Điện thoại: cuộn trang thì chỉ ló đầu; chỗ dừng có chữ hay liên kết bên dưới thì lặn hẳn. Đang nhập form thì ẩn.
- Máy tính (trên 700px): đang nhập form thì búp bê vẫn ở lại, chỉ thu xuống khi che chữ, liên kết hoặc ô nhập. Màn thấp từ 500px trở xuống (điện thoại xoay ngang) tính như điện thoại.
- Dòng báo của form đổi chữ, hoặc ô số lượng mở hay thu, thì búp bê tính lại chỗ đứng. Riêng lúc ăn mừng và cúi chào sau khi gửi thì diễn hết rồi mới tính lại.
- Bàn phím ảo đang mở hoặc đang xem ảnh lớn thì ẩn, ở mọi thiết bị.
- Nút × ẩn búp bê, trình duyệt nhớ lựa chọn này (`dolls-hidden` trong localStorage). Nút "Hiện lại búp bê" khi đó nằm cuối trang.
- `assets/img/dolls.webp` gộp mọi lớp ảnh (đầu, thân, tay, hoa, trái tim). Vị trí từng lớp nằm trong bảng `ART`; đổi ảnh thì phải sửa bảng này. Ảnh chỉ tải sau khi khách mở thiệp.

## Nguồn ảnh

| Ảnh | Nguồn |
|---|---|
| Hoa, phong bì, khung, mèo, bàn tiệc, nền, tranh bìa | Xuất từ PDF của Canva kèm lớp trong suốt |
| `nen-xanh`, `nen-hong` | Cùng một hoa văn, hai màu. Một pin Pinterest, đã đổi nền sang kem, làm nhạt và thay các bông bị cắt ở mép: https://www.pinterest.com/pin/118149190220179699/. **Chưa xác minh bản quyền** |
| `nen-tulip` | "Tulip", 1875, Cleveland Museum of Art, CC0: https://clevelandart.org/art/1937.579 |
| `nen-hoa-hong` | "Glazed Chintz Fragment", khoảng 1830, Cleveland Museum of Art, CC0: https://clevelandart.org/art/1928.210 |
| `nen-bo-hoa` | "Glazed Chintz Fragment", khoảng 1830, Cleveland Museum of Art, CC0: https://clevelandart.org/art/1928.211 |
| `love-01` … `love-21` | `resources/Love story imgs`, cắt theo khung Canva |
| `album-01` … `album-20` | `resources/Ảnh cưới`, theo thứ tự: NHT_8224, 7921, 8157, 8237, 8507, 8143, (giày cưới), 8247, 7932, 8207, 8953, 9303, 9071, 8970, 9171, 9052, 9049, 9258, 8949, 9155. Ảnh giày cưới (07) lấy từ PDF của Canva vì không có ảnh gốc |

## Nhạc nền

1. Chép file nhạc vào `assets/audio/music.mp3`. Nên nén dưới ~5MB, 128kbps là đủ.
2. Đổi đường dẫn hoặc âm lượng (0 → 1) bằng `musicSrc` và `musicVolume` trong `js/config.js`.

Cách hoạt động:
- Cảnh mở đầu không có nhạc. Nhạc bắt đầu khi khách bấm con dấu, âm lượng tăng dần trong 1.5s và lặp lại liên tục.
- Nút tròn góc dưới phải dùng để tắt/bật.
- Điện thoại (≤ 700px): cuộn xuống quá 24px thì nút mờ đi để không che chữ, nhạc vẫn phát. Cuộn lên 8px, về gần đầu trang hoặc tới cuối trang thì nút hiện lại. Tab tới nút thì nút luôn hiện.
- Nhạc tự dừng khi khách chuyển tab hoặc khoá màn hình, và phát lại khi quay về.
- Nếu không tìm thấy file nhạc, nút tự ẩn và trang vẫn chạy bình thường.
- Mở thẳng một màn bằng hash thì nhạc không tự phát: trình duyệt chỉ cho phát sau khi khách bấm.

## Hiệu ứng

- Con dấu ở bìa nhấp nháy nhẹ sau khi cảnh mở đầu xong: `sealBeat` (con dấu) và `sealGlow` (quầng hồng) trong `css/style.css`, nhịp là `--beat` ở `.seal`. Bấm mở thì dừng tại chỗ; bật "giảm chuyển động" thì đứng yên, không có quầng. Bấm phong bì thì phong bì nhấc lên và bìa mờ dần.
- Chữ và khối hiện dần khi cuộn tới. Màn mở lần đầu có hiệu ứng riêng, xem mục "Hiệu ứng mở đầu của bốn màn".
- Số đếm ngược "rơi" nhẹ khi đổi giá trị.
- Rê chuột hoặc Tab tới một thẻ trong cụm phong bì: thẻ phóng to, nhấc lên (thẻ "Thông tin buổi tiệc" rút lên khỏi phong bì), hoa đung đưa, phần còn lại nhạt đi. Độ nhấc, nghiêng, phóng là `--lift`, `--tilt`, `--grow` ở `.c-env`, `.c-pink`, `.c-green` trong `css/style.css`. Màn cảm ứng: thẻ lún xuống khi chạm.

Font Google thay cho font trả phí của Canva: Noto Serif Display (tiêu đề), Noto Serif (đoạn văn), Montserrat, Ysabeau, Space Grotesk, Italianno, Pinyon Script. Tất cả có đủ dấu tiếng Việt.

Người dùng bật "giảm chuyển động" trong hệ điều hành sẽ không thấy animation và cảnh mở đầu.

## Đăng web

Web đang chạy trên Cloudflare Worker `wd`: https://wd.tc626.workers.dev

- Worker đã nối với repo GitHub `thangnh612/wd`. Mỗi lần push lên `main`, Cloudflare tự chạy `npx wrangler deploy`.
- Cấu hình deploy nằm trong `wrangler.jsonc`.
- `.assetsignore` liệt kê các file không đưa lên web: README, docs, tests, apps-script.
- Xem tiến trình build trong Cloudflare: Workers & Pages → `wd` → Deployments.

Thẻ `og:image` đang là đường dẫn tương đối. Sau khi có domain, đổi thành URL đầy đủ để Zalo/Facebook hiện ảnh xem trước.
