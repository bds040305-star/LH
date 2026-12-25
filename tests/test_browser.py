"""Figma prototype acceptance tests. Run: python3 -m unittest discover -s tests -v
Set CHROMIUM_PATH if Chromium is installed outside the default Playwright location.
"""
import functools, http.server, json, os, threading, unittest
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
REG = json.loads((ROOT/'js/prototype-registry.js').read_text().split('=',1)[1].rstrip(';\n'))
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def translate_path(self, path):
        if path.startswith('/LH/'):path=path[3:]
        return super().translate_path(path)

class BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.base=f'http://127.0.0.1:{cls.server.server_port}/LH/'
        cls.pw=sync_playwright().start()
        opts={'args':['--no-sandbox','--disable-gpu']}
        if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
        cls.browser=cls.pw.chromium.launch(**opts)
    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.pw.stop();cls.server.shutdown();cls.server.server_close()
    def setUp(self):
        self.context=self.browser.new_context(viewport={'width':390,'height':844})
        self.page=self.context.new_page();self.errors=[]
        self.page.on('pageerror',lambda e:self.errors.append(str(e)))
        self.page.on('response',lambda r:self.errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    def tearDown(self):
        self.context.close();self.assertEqual(self.errors,[])
    def goto(self,route):
        self.page.goto(self.base+route,wait_until='domcontentloaded')
    def expect(self,node,overlay=False):
        self.page.wait_for_function('([id,overlay]) => document.querySelector(overlay?"#modal-root>div":"#app>div")?.dataset.screen===id',arg=[node,overlay])
    def click(self,selector,node=None,overlay=False):
        self.page.locator(selector).first.click()
        if node:self.expect(node,overlay)
    def test_01_all_151_template_files_and_source_assets(self):
        self.assertEqual(len(REG['states']),151)
        self.assertEqual(sum(len(x) for x in REG['graph'].values()),293)
        for node,state in REG['states'].items():
            file=ROOT/'prototype/screens'/f'{node.replace(":","-")}.html'
            self.assertTrue(file.is_file(),node)
            self.assertNotIn('figma.com/api/mcp/asset',file.read_text())
            self.assertTrue((ROOT/state['route']).is_file(),state['route'])
        for p in (ROOT/'images/prototype').iterdir():self.assertGreater(p.stat().st_size,0)
    def test_02_filters_and_qualification(self):
        self.goto('custom-list.html')
        self.click('[data-action=filter][data-value="수원시"]','1143:879')
        self.click('[data-action=filter][data-value="매입임대"]','1143:1075')
        self.click('[data-action=filter][data-value="매입임대"]','1143:879')
        self.click('[data-action=filter][data-value="수원시"]','1108:5888')
        self.click('main [data-next="1108:5902"]','1108:5902')
        self.click('[data-action=qual][data-value="청년 연령 기준"]','1140:1422')
        self.click('[data-action=qual][data-value="무주택·소득·자산 기준"]','1140:1654')
        self.click('[data-action=save-deadline]','1140:2015')
        self.click('main [data-next="1108:5916"]','1108:5916')
        self.click('[data-action=doc][data-value="주민등록등본"]','1140:4606')
    def test_03_signature_flow(self):
        self.goto('document-checklist.html')
        self.click('main [data-next="1108:6078"]','1108:6078',True)
        self.click('[data-action=channel][data-value="문자"]')
        self.click('[data-action=send-demo]','1108:5928')
        self.click('main [data-next="1108:5941"]','1108:5941')
        self.click('main [data-next="1108:5950"]','1108:5950')
        self.click('[data-action=consent]','1108:5962')
        self.click('main [data-next="1108:5974"]','1108:5974')
        canvas=self.page.locator('canvas');canvas.scroll_into_view_if_needed();r=canvas.bounding_box()
        self.page.mouse.move(r['x']+50,r['y']+55);self.page.mouse.down()
        self.page.mouse.move(r['x']+190,r['y']+110,steps=10);self.page.mouse.up()
        self.expect('1108:5986');self.click('[data-action=signature-complete]','1108:6021')
        self.click('main [data-next="1108:6008"]','1108:6008')
    def test_04_calendar_map_and_profile(self):
        self.goto('schedule.html')
        self.click('[data-action=day][data-value="24"]','1146:4128')
        self.click('[data-action=add-schedule]','1146:3453')
        self.click('[data-action=confirm-schedule]','1146:3467')
        self.click('[data-action=return-schedule]','1146:8791')
        self.click('[data-action=day][data-value="20"]','1146:8697')
        self.click('[data-action=tab][data-value="부동산맵"]','1108:6064')
        self.click('[data-action=region-open]','1140:3198',True)
        self.click('[data-action=region-choice][data-value="서울특별시"]')
        self.click('[data-action=region-confirm]','1140:7147')
        self.click('main [data-next="1108:6152"]','1108:6152')
        self.click('[data-action=tab][data-value="MY"]','1108:6111')
        self.click('[data-next="1108:6172"]','1108:6172')
    def test_05_mobile_desktop_and_semantics(self):
        for width in (320,375,390,768,1440):
            self.page.set_viewport_size({'width':width,'height':844})
            self.goto('index.html')
            self.page.evaluate('document.fonts.ready')
            self.assertEqual(self.page.locator('h1').count(),1)
            self.assertEqual(self.page.locator('main').count(),1)
            self.assertEqual(self.page.locator('nav ul li').count(),5)
            self.assertLessEqual(self.page.evaluate('document.documentElement.scrollWidth'),width)
            self.assertTrue(self.page.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)'))
        self.click('[data-action=overlay]','1140:3076',True)
        self.page.keyboard.press('Escape')
        self.assertEqual(self.page.locator('[role=dialog]').count(),0)

    def test_06_applied_conditions_and_income_switch(self):
        self.goto('custom-conditions.html')
        self.click('[data-action=region-open]','1140:3124',True)
        self.click('[data-action=region-choice][data-value="서울특별시"]')
        self.click('[data-action=region-confirm]','1108:6197')
        switch=self.page.get_by_role('switch')
        switch.locator('.income-switch-track').click()
        self.assertEqual(switch.get_attribute('aria-checked'),'true')
        switch.press('Space')
        self.assertEqual(switch.get_attribute('aria-checked'),'false')
        switch.click()
        self.assertEqual(switch.get_attribute('aria-checked'),'true')
        self.click('[data-action=condition-choice][data-value="전세임대"]')
        self.click('[data-action=condition-choice][data-value="신혼부부"]')
        self.click('[data-action=apply-conditions]','1108:5888')
        self.assertEqual([x.strip() for x in self.page.locator('[data-action=applied-filter]').all_text_contents()],['서울특별시','전세임대','신혼부부'])
        card=self.page.locator('[data-action=open-notice]').first
        self.assertIn('서울특별시 신혼부부 전세임대',card.inner_text())
        self.page.locator('header [data-next="1108:5852"]').click()
        self.expect('1108:6197')
        self.assertEqual(self.page.get_by_role('switch').get_attribute('aria-checked'),'true')
        self.click('[data-action=region-open]','1140:3124',True)
        self.click('[data-action=region-choice][data-value="부산광역시"]')
        self.click('[data-action=region-confirm]','1108:6245')
        self.click('[data-action=condition-choice][data-value="매입임대"]')
        self.click('[data-action=condition-choice][data-value="청년 1인"]')
        self.click('[data-action=apply-conditions]','1108:5888')
        # Result chips can be toggled independently without returning to stale Figma states.
        self.click('[data-action=applied-filter][data-value="0"]')
        self.assertGreater(self.page.locator('[data-action=open-notice]').count(),1)
        self.click('[data-action=applied-filter][data-value="0"]')
        self.assertEqual(self.page.locator('[data-action=open-notice]').count(),1)
        self.page.reload(wait_until='domcontentloaded')
        self.page.locator('[data-action=open-notice]').first.wait_for()
        card=self.page.locator('[data-action=open-notice]').first
        title='부산광역시 청년 매입임대'
        self.assertIn(title,card.inner_text())
        self.assertNotIn('수원시',card.inner_text())
        card.click()
        self.expect('1108:5902')
        self.assertIn(title,self.page.locator('main').inner_text())
        self.click('main [data-next="1108:5916"]','1140:3927')
        self.assertIn(title,self.page.locator('main').inner_text())

    def test_07_header_search_popup(self):
        for width in (320,390,1440):
            self.page.set_viewport_size({'width':width,'height':844})
            self.goto('index.html')
            self.page.get_by_role('button',name='공고 검색').click()
            dialog=self.page.get_by_role('dialog',name='통합 검색')
            dialog.wait_for()
            self.assertLessEqual(dialog.bounding_box()['width'],width)
            self.assertLessEqual(dialog.bounding_box()['y'],1)
            query=dialog.get_by_role('searchbox')
            query.fill('부산 청년 매입임대')
            self.assertEqual(dialog.locator('.utility-result').count(),1)
            self.assertIn('부산광역시 청년 매입임대',dialog.locator('.utility-result').inner_text())
            query.fill('없는검색어')
            self.assertIn('검색 결과가 없어요',dialog.inner_text())
            query.fill('서울 행복주택');query.press('Enter')
            self.assertEqual(dialog.locator('.utility-result').count(),1)
            self.page.keyboard.press('Escape')
            self.assertEqual(self.page.get_by_role('dialog').count(),0)
            self.assertTrue(self.page.get_by_role('button',name='공고 검색').evaluate('el=>el===document.activeElement'))
        self.page.get_by_role('button',name='공고 검색').click()
        dialog=self.page.get_by_role('dialog',name='통합 검색')
        dialog.get_by_role('button',name='서울 행복주택',exact=True).click()
        dialog.locator('.utility-result').click()
        self.expect('1108:5902')
        self.assertIn('서울 강서구 행복주택',self.page.locator('main').inner_text())
        self.page.reload(wait_until='domcontentloaded')
        self.page.wait_for_function("document.querySelector('main').innerText.includes('서울 강서구 행복주택')")
        self.click('main [data-next="1108:5916"]','1140:3927')
        self.assertIn('서울 강서구 행복주택',self.page.locator('main').inner_text())
        # A later original Figma card must not reuse the search result.
        self.goto('custom-list.html')
        self.click('main [data-next="1108:5902"]','1108:5902')
        self.assertIn('수원시 청년 매입임대',self.page.locator('main').inner_text())

    def test_08_consultation_chat_and_navigation(self):
        self.goto('index.html')
        self.page.get_by_role('button',name='상담 안내').click()
        dialog=self.page.get_by_role('dialog',name='청약 상담')
        dialog.get_by_role('button',name='제출 서류 준비',exact=True).click()
        self.assertIn('서류 체크리스트에서',dialog.inner_text())
        question=dialog.get_by_role('textbox',name='상담 질문')
        question.fill('마감일은 어디서 확인해요?')
        dialog.get_by_role('button',name='보내기').click()
        self.assertIn('내 일정에서 접수 마감',dialog.inner_text())
        dialog.get_by_role('button',name='내 일정').click()
        self.expect('1108:6039')
        self.assertEqual(self.page.get_by_role('dialog').count(),0)

    def test_09_saved_notices_and_independent_preparation(self):
        self.goto('custom-list.html')
        self.click('[data-action=open-notice][data-value="figma-seoul"]','1108:5902')
        self.click('[data-action=toggle-save]')
        self.assertEqual(self.page.locator('[data-action=toggle-save]').get_attribute('aria-pressed'),'true')
        self.click('[data-action=save-deadline]','1140:1771')
        self.click('main [data-next="1108:5916"]','1140:3927')
        self.assertIn('서울 강서구 행복주택',self.page.locator('main').inner_text())
        self.click('[data-action=doc][data-value="주민등록등본"]','1140:4041')
        self.goto('document-checklist.html?notice=figma-seoul')
        self.expect('1140:4041')
        self.goto('document-checklist.html?notice=figma-suwon')
        self.expect('1108:5916')
        self.goto('index.html')
        self.assertIn('저장한 관심 공고 1건',self.page.locator('[data-name="관심 공고"]').inner_text())
        self.click('[data-action=open-interests]','1108:5888')
        self.assertEqual(self.page.locator('main [data-action=open-notice]').count(),1)
        self.assertIn('서울 강서구 행복주택',self.page.locator('main [data-action=open-notice]').inner_text())
        self.goto('schedule.html')
        self.assertIn('2026.09.18',self.page.locator('.lh-saved-deadlines').inner_text())
        self.goto('application-status.html')
        self.assertIn('신청 이력 예시',self.page.locator('main').inner_text())
        self.assertIn('수원시 청년 매입임대',self.page.locator('main').inner_text())

    def test_10_home_count_map_and_pending_family_documents(self):
        self.goto('custom-conditions.html')
        self.click('[data-action=region-open]','1140:3124',True)
        self.click('[data-action=region-choice][data-value="서울특별시"]')
        self.click('[data-action=region-confirm]','1108:6197')
        self.click('[data-action=apply-conditions]','1108:5888')
        count=self.page.locator('main [data-action=open-notice]').count()
        self.goto('index.html')
        self.assertEqual(self.page.locator('[data-name="맞춤 공고 요약"] h3').first.inner_text(),str(count)+'건')
        self.goto('estate-map.html')
        self.assertEqual(len(set(self.page.locator('main [data-action=open-notice]').all_text_contents())),self.page.locator('main [data-action=open-notice]').count())
        self.click('[data-action=map-filter][data-value="내 조건만"]')
        self.page.wait_for_timeout(300)
        self.assertEqual(self.page.locator('main [data-action=open-notice]').count(),0)
        self.goto('document-checklist.html?notice=figma-suwon')
        self.click('main [data-next="1108:6078"]','1108:6078',True)
        self.click('[data-action=send-demo]','1108:5928')
        self.click('[data-action=return-docs]','1108:5916')
        self.assertIn('서명 요청 중',self.page.locator('[data-name="가족 서명"]').inner_text())
        self.click('[data-action=doc][data-value="통장 사본"]','1140:5524')
        self.assertIn('서명 요청 중',self.page.locator('[data-name="가족 서명"]').inner_text())

    def test_11_home_default_filter_matches_list(self):
        self.goto('custom-list.html')
        self.click('[data-action=filter][data-value="수원시"]','1143:879')
        self.goto('index.html')
        self.assertEqual(self.page.locator('[data-name="맞춤 공고 요약"] h3').first.inner_text(),'1건')
        self.click('main [data-next="1108:5888"]','1143:879')
        self.assertEqual(self.page.locator('main [data-action=open-notice]').count(),1)

    def test_12_korean_words_do_not_split_across_lines(self):
        # Check rendered Korean text runs in every design state at the reference
        # mobile width and scaled narrow/desktop viewports.
        self.goto('index.html')
        self.page.evaluate('document.fonts.ready')
        files=sorted((ROOT/'prototype/screens').glob('*.html'))
        self.assertEqual(len(files),151)
        for width in (320,390,1440):
            self.page.set_viewport_size({'width':width,'height':844})
            self.page.evaluate('(w)=>document.documentElement.style.setProperty("--lh-mobile-scale",Math.min(1,w/390))',width)
            checked=0
            for file in files:
                self.page.evaluate('(html)=>{document.querySelector("#app").innerHTML=html;document.querySelector("#modal-root").replaceChildren()}',file.read_text())
                result=self.page.evaluate(r"""() => {
                  let count=0, errors=[];
                  const walker=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_TEXT);
                  let n;
                  while(n=walker.nextNode()){
                    const el=n.parentElement;
                    if(!el || el.closest('[hidden],.sr-only,script,style') || !el.getClientRects().length || getComputedStyle(el).visibility==='hidden') continue;
                    const range=document.createRange();
                    for(const word of n.textContent.matchAll(/[가-힣]{2,}/g)){
                      range.setStart(n,word.index);range.setEnd(n,word.index+word[0].length);
                      const boxes=[...range.getClientRects()];
                      if(!boxes.length)continue;
                      count++;
                      if(Math.max(...boxes.map(x=>x.top))-Math.min(...boxes.map(x=>x.top))>3)errors.push(word[0]);
                    }
                  }
                  return {count,errors};
                }""")
                checked+=result['count']
                self.assertEqual(result['errors'],[],(width,file.name))
            self.assertGreater(checked,1000,width)
