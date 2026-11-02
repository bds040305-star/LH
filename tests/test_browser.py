"""Run: python3 -m unittest discover -s tests -v
Requires Python Playwright and Chromium. Uses a private local HTTP server.
Set LH_SCREENSHOTS_DIR to retain the 23 reference-state screenshots.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
import unittest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        # Simulate a GitHub Pages project URL without changing production files.
        if path.startswith("/LH/"):path=path[3:]
        return super().translate_path(path)

    def log_message(self, *_):
        pass

class BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(ROOT)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}/'
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=1)
        self.page = self.context.new_page()
        self.errors = []
        self.failed = []
        self.external = []
        self.page.on('pageerror', lambda err:self.errors.append(str(err)))
        self.page.on('response', lambda r:self.failed.append(f'{r.status} {r.url}') if r.status>=400 else None)
        self.page.on('request', lambda r:self.external.append(r.url) if not r.url.startswith(self.base) and not r.url.startswith('data:') else None)

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [], 'JavaScript errors')
        self.assertEqual(self.failed, [], 'HTTP errors')
        self.assertEqual(self.external, [], 'Unexpected external dependencies')

    def go(self, path):
        self.page.goto(self.base+path, wait_until='networkidle')

    def action(self, action):
        self.page.locator(f'[data-action="{action}"]').click()

    def test_01_all_pages_assets_and_mobile_layout(self):
        for path in ROOT.glob('*.html'):
            if path.stem in ('header','footer','screens','style-guide'):
                continue
            with self.subTest(page=path.name):
                self.go(path.name)
                self.assertTrue(self.page.locator('main').is_visible())
                self.assertEqual(self.page.locator('.statusbar').count(),0)
                self.assertNotIn('9:41',self.page.locator('body').inner_text())
                self.assertEqual(self.page.locator('.nav a').count(), 5)
                self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth > innerWidth'))
                self.assertTrue(self.page.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)'))

    def test_02_conditions_save_reset_and_income(self):
        self.go('custom-conditions.html')
        self.action('region')
        self.page.locator('[data-region="경기도 · 수원시"]').click()
        self.page.locator('[data-choice="household"]').filter(has_text='청년 1인').click()
        self.action('income-toggle')
        self.assertIn('4 / 4', self.page.locator('.progress-label').inner_text())
        self.action('income')
        self.assertTrue(self.page.get_by_role('dialog').is_visible())
        self.page.keyboard.press('Escape')
        self.assertEqual(self.page.get_by_role('dialog').count(),0)
        self.action('save-conditions')
        self.page.wait_for_url('**/custom-list.html')
        self.go('custom-conditions.html')
        self.assertIn('수원시', self.page.locator('#selected-region').inner_text())
        self.action('reset-conditions')
        self.assertIn('1 / 4',self.page.locator('.progress-label').inner_text())

    def test_03_bookmarks_and_filters(self):
        self.go('custom-list.html')
        self.page.locator('[data-bookmark="0"]').click()
        self.assertTrue(self.page.locator('[data-bookmark="0"] img').get_attribute('src').endswith('bookmark-saved.svg'))
        self.page.locator('[data-list-filter="2"]').click()
        self.assertEqual(self.page.locator('.notice').count(),1)
        self.page.reload(wait_until='networkidle')
        self.assertEqual(self.page.locator('[data-bookmark="0"]').get_attribute('aria-pressed'),'true')
        self.page.locator('[data-list-filter="1"]').click()
        self.assertEqual(self.page.locator('.notice').count(),1)
        self.assertIn('하남시',self.page.locator('.notice').inner_text())
        self.go('index.html')
        self.assertIn('수원시',self.page.locator('.notice').inner_text())

    def request(self, channel):
        self.go('document-checklist.html')
        self.action('share')
        self.page.locator(f'[data-channel="{channel}"]').click()
        self.action('send')
        self.page.wait_for_url('**/signature-sent.html')
        self.page.get_by_role('link',name='서류 확인하기',exact=True).click()
        self.page.wait_for_url('**/signature-request.html')

    def test_04_complete_signature_and_persistence(self):
        self.request('문자')
        self.assertTrue(self.page.locator('[data-action="start-signature"]').is_disabled())
        self.page.locator('#consent').check()
        self.page.wait_for_url('**/signature-consent.html')
        self.action('start-signature')
        self.page.wait_for_url('**/signature-pad.html')
        self.assertTrue(self.page.locator('[data-action="complete-signature"]').is_disabled())
        canvas=self.page.locator('canvas').bounding_box()
        self.page.mouse.move(canvas['x']+35,canvas['y']+40)
        self.page.mouse.down()
        self.page.mouse.move(canvas['x']+170,canvas['y']+110,steps=15)
        self.page.mouse.up()
        self.assertFalse(self.page.locator('[data-action="complete-signature"]').is_disabled())
        self.assertEqual(self.page.locator('#live-preview img').count(),1)
        self.action('clear-signature')
        self.assertTrue(self.page.locator('[data-action="complete-signature"]').is_disabled())
        self.page.locator('canvas').scroll_into_view_if_needed()
        canvas=self.page.locator('canvas').bounding_box()
        self.page.mouse.move(canvas['x']+20,canvas['y']+60)
        self.page.mouse.down();self.page.mouse.move(canvas['x']+130,canvas['y']+90,steps=10);self.page.mouse.up()
        self.page.wait_for_url('**/signature-preview.html')
        self.action('complete-signature')
        self.page.wait_for_url('**/signature-complete.html')
        self.assertIn('서명이 전달됐어요',self.page.locator('h2').inner_text())
        self.page.reload(wait_until='networkidle')
        self.assertIn('서명이 전달됐어요',self.page.locator('h2').inner_text())
        self.action('return-applicant')
        self.page.wait_for_url('**/document-signed.html')
        self.assertIn('4 / 5',self.page.locator('.progress-label').inner_text())
        self.assertTrue(self.page.locator('.signature-preview img').is_visible())
        self.page.locator('#bank-copy').check()
        self.assertIn('5 / 5',self.page.locator('.progress-label').inner_text())
        self.action('reset-demo')
        self.page.wait_for_url('**/document-checklist.html')
        self.assertIn('3 / 5',self.page.locator('.progress-label').inner_text())

    def test_05_kakao_open_status_and_reminder(self):
        self.request('카카오톡')
        self.go('document-checklist.html')
        self.assertIn('가족이 서류를 확인했어요',self.page.locator('.request-track').inner_text())
        self.page.get_by_role('link',name='요청 다시 보내기').click()
        self.action('resend')
        self.page.wait_for_url('**/signature-share.html?resend=1')
        self.action('send')
        self.page.wait_for_url('**/signature-sent.html')
        self.page.get_by_role('link',name='서류 준비로 돌아가기').click()
        self.page.wait_for_url('**/signature-status.html')
        self.assertIn('요청함',self.page.locator('.request-track').inner_text())

    def test_06_modal_focus_trap_and_dismiss(self):
        self.go('index.html')
        self.action('quick')
        self.page.wait_for_url('**/home-menu.html')
        self.assertTrue(self.page.get_by_role('dialog').evaluate('(el)=>el===document.activeElement'))
        self.page.keyboard.press('Shift+Tab')
        self.assertEqual(self.page.locator(':focus').inner_text().split('\n')[0],'도움말')
        self.page.keyboard.press('Tab')
        self.assertEqual(self.page.locator(':focus').get_attribute('data-action'),'close')
        self.page.keyboard.press('Escape')
        self.page.wait_for_url('**/index.html')
        self.assertEqual(self.page.evaluate('document.body.style.overflow'),'')

    def test_07_map_and_notice_selection(self):
        self.go('estate-map.html')
        self.assertEqual(self.page.locator('[data-pin]').count(),2)
        self.page.locator('[data-map="all"]').click()
        self.assertEqual(self.page.locator('[data-pin]').count(),3)
        self.page.locator('[data-pin="2"]').click()
        self.page.wait_for_url('**/notice-detail.html?id=2')
        self.assertIn('하남시',self.page.locator('.detail-title').inner_text())

    def test_08_calendar_and_mypage(self):
        self.go('notice-detail.html?id=1')
        self.action('add-schedule')
        self.go('schedule.html')
        self.assertIn('성남시',self.page.locator('#day-tasks').inner_text())
        self.page.locator('[data-day="17"]').click()
        self.assertIn('등록된 일정이 없어요',self.page.locator('#day-tasks').inner_text())
        self.page.locator('[data-day="18"]').click()
        self.assertIn('가족 서명 확인',self.page.locator('#day-tasks').inner_text())
        self.action('next-week')
        self.assertIn('20일',self.page.locator('#selected-day').inner_text())
        self.go('mypage.html')
        self.action('files')
        self.assertTrue(self.page.locator('#my-files').is_visible())
        self.page.get_by_role('link',name='진행 현황',exact=False).click()
        self.page.wait_for_url('**/application-status.html')

    def test_09_responsive(self):
        for width in (320,390,768):
            self.page.set_viewport_size({'width':width,'height':844})
            for path in ('index.html','custom-conditions.html','signature-pad.html','mypage.html'):
                self.go(path)
                self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth > innerWidth'),(width,path))
                self.assertLessEqual(self.page.locator('.app').bounding_box()['width'],390)

    def test_10_gallery_all_23_states_and_screenshots(self):
        self.page.set_viewport_size({'width':1600,'height':1100})
        self.go('screens.html')
        self.assertEqual(self.page.locator('iframe').count(),23)
        for width in (320,390):
            self.page.set_viewport_size({'width':width,'height':844})
            self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth > innerWidth'), 'Gallery horizontal overflow')
        self.page.set_viewport_size({'width':1600,'height':1100})
        urls=self.page.locator('.screen-card>a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')
        self.assertEqual(len(set(urls)),23)
        self.assertTrue(all('?' not in url for url in urls))
        folder=os.environ.get('LH_SCREENSHOTS_DIR')
        if folder:
            Path(folder).mkdir(parents=True,exist_ok=True)
            self.page.screenshot(path=str(Path(folder)/'all-screens.png'),full_page=True)
        self.page.set_viewport_size({'width':390,'height':1050})
        for i,url in enumerate(urls,1):
            with self.subTest(screen=i,url=url):
                self.go(url+('&' if '?' in url else '?')+'gallery=1')
                self.assertTrue(self.page.locator('main').is_visible())
                self.assertEqual(self.page.locator('.statusbar').count(),0)
                self.assertNotIn('9:41',self.page.locator('body').inner_text())
                self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth > innerWidth'))
                self.page.evaluate('document.fonts.ready')
                if folder:self.page.screenshot(path=str(Path(folder)/f'{i:02}.png'),full_page=True)
        self.assertIsNone(self.page.evaluate('localStorage.getItem("lh-redesign-v1")'))

    def test_11_search_and_help(self):
        self.go('index.html')
        self.action('search')
        self.page.locator('#search-query').fill('성남시')
        self.action('search-submit')
        self.page.wait_for_url('**/notice-detail.html?id=1')
        self.assertIn('성남시',self.page.locator('.detail-title').inner_text())
        self.go('help.html')
        self.page.locator('summary').first.click()
        self.assertTrue(self.page.locator('details').first.get_attribute('open') is not None)

    def test_12_all_standalone_links_resolve(self):
        from urllib.parse import urljoin, urlsplit, unquote
        from urllib.request import urlopen
        registry=json.loads((ROOT/'screens.json').read_text())
        self.assertEqual(len(registry),23)
        targets=set()
        for item in registry:
            self.assertTrue((ROOT/item['file']).is_file())
            self.go(item['file']+'?gallery=1')
            for href in self.page.locator('a[href]').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))'):
                self.assertNotEqual(href,'#','Placeholder link')
                targets.add(urljoin(self.page.url,href))
        for target in targets:
            self.assertTrue(target.startswith(self.base),'Link escapes new project folder')
            with urlopen(target) as response:
                self.assertEqual(response.status,200,target)

    def test_13_style_guide_and_local_font(self):
        self.go('style-guide.html')
        self.page.evaluate('document.fonts.ready')
        self.assertTrue(self.page.evaluate('(font) => document.fonts.check(font)', '15px "LH Noto Sans KR"'))
        self.assertIn('UI 기준 정비',self.page.locator('h1').inner_text())
        self.assertEqual(self.page.locator('.swatch').count(),7)
        self.go('index.html')
        self.assertEqual(self.page.locator('.btn').first.evaluate('(el)=>getComputedStyle(el).backgroundColor'),'rgb(0, 102, 179)')
        self.assertEqual(self.page.locator('.nav').evaluate('(el)=>el.getBoundingClientRect().height'),80)
        self.assertTrue(self.page.locator('.nav img').evaluate_all('(images)=>images.every(i=>i.src.includes("/images/figma/nav-") && getComputedStyle(i).filter==="none" && getComputedStyle(i).opacity==="1")'))
        import hashlib
        sources=json.loads((ROOT/'images/figma/sources.json').read_text())
        self.assertEqual(len(sources),14)
        for source in sources:
            self.assertEqual(hashlib.sha256((ROOT/'images/figma'/source['file']).read_bytes()).hexdigest(),source['sha256'])

    def test_14_map_region_returns_to_map_and_notice_is_preserved(self):
        self.go('estate-map.html')
        self.action('map-region')
        self.page.wait_for_url('**/region-select.html?from=map')
        self.page.locator('[data-region="서울특별시"]').click()
        self.page.wait_for_url('**/estate-map.html')
        self.assertIn('서울특별시',self.page.locator('.select').inner_text())
        self.page.locator('[data-pin="1"]').click()
        self.page.wait_for_url('**/notice-detail.html?id=1')
        self.page.get_by_role('link',name='서류 준비 시작하기').click()
        self.page.wait_for_url('**/document-checklist.html')
        self.assertIn('성남시',self.page.locator('h2').inner_text())
        self.page.locator('.header .back').click()
        self.page.wait_for_url('**/notice-detail.html')
        self.assertIn('성남시',self.page.locator('.detail-title').inner_text())
        self.go('application-status.html')
        self.assertIn('성남시',self.page.locator('main').inner_text())
        self.go('mypage.html')
        self.assertIn('성남시',self.page.locator('.panel').inner_text())

    def test_15_preparation_checks_are_editable_and_persist(self):
        self.go('document-checklist.html')
        self.page.locator('[data-doc="주민등록등본"]').uncheck()
        self.assertIn('2 / 5', self.page.locator('.progress-label').inner_text())
        self.page.reload(wait_until='networkidle')
        self.assertFalse(self.page.locator('[data-doc="주민등록등본"]').is_checked())
        self.page.locator('[data-doc="주민등록등본"]').check()
        self.assertIn('3 / 5', self.page.locator('.progress-label').inner_text())
        self.go('document-signed.html')
        self.page.locator('[data-doc="소득 증빙 서류"]').uncheck()
        self.page.locator('#bank-copy').check()
        self.action('remaining')
        self.assertTrue(self.page.url.endswith('document-signed.html'))
        self.assertTrue(self.page.locator('#toast').is_visible())
        self.page.locator('[data-doc="소득 증빙 서류"]').check()
        self.action('remaining')
        self.page.wait_for_url('**/application-status.html')

    def test_16_home_tasks_stats_and_bookmark_removal(self):
        self.go('index.html')
        task=self.page.locator('[data-task="주민등록등본 준비"]')
        self.assertEqual(task.get_attribute('aria-pressed'),'true')
        task.click()
        self.assertEqual(self.page.locator('[data-task="주민등록등본 준비"]').get_attribute('aria-pressed'),'false')
        self.page.reload(wait_until='networkidle')
        self.assertEqual(self.page.locator('[data-task="주민등록등본 준비"]').get_attribute('aria-pressed'),'false')
        self.page.get_by_role('link',name='마감 임박 공고 1건 보기').click()
        self.page.wait_for_url('**/custom-list.html?filter=closing')
        self.assertEqual(self.page.locator('.notice').count(),1)
        self.assertIn('하남시',self.page.locator('.notice').inner_text())
        self.page.locator('[data-list-filter="0"]').click()
        self.page.locator('[data-bookmark="0"]').click()
        self.page.locator('[data-list-filter="2"]').click()
        self.page.locator('[data-bookmark="0"]').click()
        self.assertEqual(self.page.locator('.notice').count(),0)
        self.assertIn('저장한 관심 공고가 없어요',self.page.locator('#notice-results').inner_text())
        self.go('document-checklist.html')
        self.assertIn('2 / 5',self.page.locator('.progress-label').inner_text())
        self.go('index.html')
        self.page.locator('[data-task="가족 서명 요청"]').click()
        self.page.wait_for_url('**/signature-share.html')

    def test_17_auxiliary_buttons_and_clipboard_fallback(self):
        self.go('index.html')
        self.action('consult')
        self.assertIn('1600-1004',self.page.get_by_role('dialog').inner_text())
        self.page.get_by_role('button',name='닫기',exact=True).click()
        self.action('privacy')
        self.assertIn('브라우저에만 저장',self.page.get_by_role('dialog').inner_text())
        self.page.get_by_role('button',name='닫기',exact=True).click()
        self.action('search')
        self.action('search-submit')
        self.assertTrue(self.page.locator('#search-query').is_visible())
        self.page.locator('#search-query').fill('성남시')
        self.page.locator('#search-query').press('Enter')
        self.page.wait_for_url('**/notice-detail.html?id=1')
        self.go('signature-share.html')
        self.action('copy-link')
        self.assertIn('signature-request.html',self.page.locator('#share-link').input_value())
        self.page.get_by_role('link',name='가족 서명 화면 열어보기').click()
        self.page.wait_for_url('**/signature-request.html')
        self.go('style-guide.html')
        self.action('privacy')
        self.assertTrue(self.page.get_by_role('dialog').is_visible())
        self.page.get_by_role('button',name='확인',exact=True).click()
        self.assertEqual(self.page.get_by_role('dialog').count(),0)

    def test_18_calendar_controls_cross_month_boundaries(self):
        self.go('schedule.html')
        for _ in range(4):self.action('next-week')
        self.assertIn('10월',self.page.locator('.calendar-head').inner_text())
        days=self.page.locator('[data-day]').evaluate_all('(els)=>els.map(el=>Number(el.dataset.day))')
        self.assertTrue(all(1<=day<=31 for day in days))
        for _ in range(6):self.action('prev-week')
        self.assertIn('8월',self.page.locator('.calendar-head').inner_text())

    def test_19_region_confirm_all_choices_and_map_toggle(self):
        self.go('custom-conditions.html')
        for field,choices in [('rent',['전세임대','매입임대','분양']),('household',['한부모 가정','청년 1인','신혼부부'])]:
            for choice in choices:
                self.page.locator(f'[data-choice="{field}"]').filter(has_text=choice).click()
                self.assertEqual(self.page.locator(f'[data-choice="{field}"]').filter(has_text=choice).get_attribute('aria-pressed'),'true')
        for region in ['전국','경기도 · 수원시','서울특별시','인천광역시','부산광역시']:
            self.action('region')
            self.page.locator(f'[data-region="{region}"]').click()
            self.page.wait_for_url('**/custom-conditions.html')
            self.assertEqual(self.page.locator('#selected-region').inner_text(),region)
        self.action('region')
        self.action('confirm-region')
        self.page.wait_for_url('**/custom-conditions.html')
        self.assertEqual(self.page.locator('#selected-region').inner_text(),'경기도 · 수원시')
        self.go('estate-map.html')
        self.page.locator('[data-map="all"]').click()
        self.page.locator('[data-map="match"]').click()
        self.assertEqual(self.page.locator('[data-pin]').count(),2)

    def test_20_domain_root_serves_only_the_new_design(self):
        self.go('')
        self.assertIn('차근차근 준비해요',self.page.locator('.home-intro').inner_text())
        self.assertEqual(self.page.locator('body').get_attribute('data-page'),'index')
        self.assertEqual(self.page.locator('.statusbar').count(),0)
        self.assertTrue(self.page.locator('script[src]').evaluate_all('(items)=>items.every(item=>item.src.includes("v=20261102-root"))'))
        for obsolete in ['header.html','footer.html','css/common.css','css/style.css','js/footer.js','js/mockup-screen.js']:
            self.assertFalse((ROOT/obsolete).exists(),obsolete)
        self.assertTrue((ROOT/'.nojekyll').is_file())
        self.action('quick')
        self.page.wait_for_url(self.base+'home-menu.html')
        self.assertTrue(self.page.get_by_role('dialog').is_visible())

    def test_21_previous_subfolder_links_redirect_to_the_same_root_page(self):
        for file in ROOT.glob('*.html'):
            with self.subTest(previous=file.name):
                self.go('lh-redesign/'+file.name+'?gallery=1')
                self.page.wait_for_url(self.base+file.name+'?gallery=1')
                self.assertNotIn('/lh-redesign/',self.page.url)
        self.go('lh-redesign/notice-detail.html?id=1#details')
        self.page.wait_for_url(self.base+'notice-detail.html?id=1#details')
        self.assertIn('성남시',self.page.locator('.detail-title').inner_text())

    def test_22_github_pages_project_prefix_and_old_links(self):
        self.go('LH/')
        self.assertTrue(self.page.locator('.app').is_visible())
        self.action('quick')
        self.page.wait_for_url(self.base+'LH/home-menu.html')
        self.page.get_by_role('link',name='맞춤 조건 설정',exact=False).click()
        self.page.wait_for_url(self.base+'LH/custom-conditions.html')
        self.action('region')
        self.page.locator('[data-region="경기도 · 수원시"]').click()
        self.page.wait_for_url(self.base+'LH/custom-conditions.html')
        self.action('save-conditions')
        self.page.wait_for_url(self.base+'LH/custom-list.html')
        self.assertEqual(self.page.locator('.notice').count(),3)
        self.go('LH/lh-redesign/notice-detail.html?id=1#details')
        self.page.wait_for_url(self.base+'LH/notice-detail.html?id=1#details')
        self.assertIn('성남시',self.page.locator('.detail-title').inner_text())
        self.assertTrue(self.page.locator('img').evaluate_all('(items)=>items.every(i=>i.complete&&i.naturalWidth>0)'))

if __name__=='__main__':
    unittest.main()
