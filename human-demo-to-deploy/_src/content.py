# -*- coding: utf-8 -*-
"""Prose, paper order, links and videos for the human-demo-to-deploy digest. Imported by build.py."""

NE = 'arXiv 非專屬散布授權（不可轉載）'

META = {
    '2611.13610': dict(ver=1, lic=NE),
    '2605.24934': dict(ver=3, lic=NE, video=[
        dict(type='yt', src='pdL46diijuY', label='HumanEgo 總覽：戴眼鏡錄示範，到機器人執行'),
    ]),
    '2606.12604': dict(ver=1, lic=NE, video=[
        dict(type='mp4', src='https://egoengine.github.io/videos/rollout/teaser/human.mp4', page='https://egoengine.github.io', label='人類第一人稱示範（6 秒）'),
        dict(type='mp4', src='https://egoengine.github.io/videos/rollout/teaser/replay_knife.mp4', page='https://egoengine.github.io', label='同一段示範轉換後在真機重播（20 秒）'),
    ]),
    '2608.02580': dict(ver=1, lic=NE, video=[
        dict(type='mp4', src='https://www-ye.github.io/ego2robot_blog/assets/ego2robot_video.mp4', page='https://www-ye.github.io/ego2robot_blog/', label='人類影片與合成出的機器人影片並排（2 分 47 秒）'),
    ]),
    '2602.16710': dict(ver=1, lic='CC BY 4.0', video=[
        dict(type='mp4', src='https://research.nvidia.com/labs/gear/egoscale/videos/EgoScaleTwitterVideo.mp4', page='https://research.nvidia.com/labs/gear/egoscale/', label='EgoScale 靈巧手任務總覽（1 分 25 秒）', note='檔案約 124 MB'),
    ]),
    '2610.13732': dict(ver=1, lic='CC BY 4.0'),
    '2610.19746': dict(ver=3, lic=NE, video=[
        dict(type='mp4', src='https://chenqi20020226.github.io/cappro-project/output_final_compressed.mp4', page='https://chenqi20020226.github.io/cappro-project/', label='左邊給一段人類影片，右邊是機器人照著做（1 分 26 秒）'),
    ]),
    '2606.28276': dict(ver=4, lic='CC BY-SA 4.0'),
    '2611.41005': dict(ver=1, lic=NE, video=[
        dict(type='yt', src='HukmroCMjPA', label='TwinScaler 總覽'),
    ]),
    '2609.03276': dict(ver=1, lic='CC BY 4.0'),
    '2607.01060': dict(ver=4, lic='CC BY 4.0', video=[
        dict(type='mp4', src='https://byeongguks.github.io/RoboWorld/static/videos/compare_pi05.mp4', page='https://byeongguks.github.io/RoboWorld/', label='左：世界模型生成的執行過程；右：同一策略的真實執行（40 秒）'),
    ]),
    '2511.11520': dict(ver=3, lic='CC BY-NC-ND 4.0', project='https://miscsubmission.github.io/world_model_policy_eval/'),
    '2603.05504': dict(ver=3, lic=NE, video=[
        dict(type='mp4', src='https://robo-pocket.github.io/static/videos/teaser.mp4', page='https://robo-pocket.github.io', label='手機畫面上疊著策略預測的軌跡，使用者當場錄修正（41 秒）'),
    ]),
    '2603.07580': dict(ver=1, lic=NE, project='https://github.com/aod321/FeasibleCap'),
    '2607.14047': dict(ver=3, lic='CC BY-NC-ND 4.0'),
    '2605.25477': dict(ver=2, lic='CC BY 4.0', video=[
        dict(type='mp4', src='https://pd-perry.github.io/expo-ft/videos/rollouts/scoop.mp4', page='https://pd-perry.github.io/expo-ft/', label='訓練後的舀糖果任務（18 秒）'),
    ]),
    '2605.00416': dict(ver=4, lic=NE, video=[
        dict(type='mp4', src='https://learning-while-deploying.github.io/media/teaser.mp4', page='https://learning-while-deploying.github.io/', label='機隊部署總覽（4 分 7 秒）', note='檔案約 81 MB'),
    ]),
    'gottascoop': dict(ver=0, lic='作者網站 PDF，未標示授權（不可轉載）', url='https://jerrywrx.github.io/data/ICRA26_4643_FI.pdf', project='https://scoopthemall.github.io/'),
    '2604.05531': dict(ver=1, lic='CC BY-NC-SA 4.0'),
    '2610.40646': dict(ver=1, lic=NE, video=[
        dict(type='mp4', src='https://personalrobotics.github.io/SwapBot/assets/media/swapbot/video/tofu_full.mp4', page='https://personalrobotics.github.io/SwapBot/', label='煎豆腐全流程，6 倍速（5 秒）'),
    ]),
}

# name: (svg height, <title>, caption html)
WIDGETS = {
    'ray': (440, '單眼相機量得到方向、量不到距離', '一台相機量得到方向、量不到距離。前五步的公釐數是本站用針孔相機模型算的示意；最後一步的成功率取自 HumanEgo（arXiv 2605.24934）的手部追蹤器比較。'),
    'views': (440, '把訓練畫面修到和上場一樣還不夠', '把畫面修到一樣還不夠。場景是本站畫的示意；成功率取自 HumanEgo 在 Water Flowers 任務的輸入表示消融，追蹤精度取自 RoboPocket（arXiv 2603.05504）。'),
    'corr': (460, '模擬成功率不準也能用來排名', '相關係數與排名誤差。SimFoundry 一例的六個數字取自該論文（arXiv 2606.28276）的 Stack Dishware 任務；標「示意」的點是本站編的。MMRV 依該論文附錄式 (2) 計算。'),
    'elbow': (440, '人手辦得到的路徑，手臂不一定跟得上', '兩節平面手臂是本站的簡化示意，速度上限是任選的；重播成功次數取自 FeasibleCap（arXiv 2603.07580），實際系統用的是七軸手臂。'),
    'snowball': (440, '誤差滾雪球與兩種修正方式', '地圖與軌跡是本站用固定亂數種子畫的示意；最後一步的成功次數取自 EXPO-FT（arXiv 2605.25477）。'),
    'cotrain': (440, '粗糙的模擬加一點真資料', '曲線是本站的玩具模型，不是論文數據；最後一步的數字取自 Gotta Scoop &#39;Em All，比的是 18 步動作預算結束時舀出的量，試驗次數論文沒有說明。'),
}

MAP_SVG = '''
<figure class="dark" id="fig-map">
<div class="svgwrap"><svg viewBox="0 0 900 312" role="img" aria-labelledby="map-t map-d">
<title id="map-t">二十篇論文在「人類示範到上機」這條鏈上的位置</title>
<desc id="map-d">五個階段由左到右：人做一遍、變成機器人資料、訓練策略、上機前先考試、上機後越用越好。下方標出本頁五節各自對應的階段與論文。</desc>
<defs><marker id="map-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#6e7681"/></marker></defs>
<g>
<rect x="10" y="14" width="160" height="62" rx="10" fill="#1c2330" stroke="#5cd0b3" stroke-width="1.5"/>
<text x="90" y="41" text-anchor="middle" class="hd">人做一遍</text><text x="90" y="62" text-anchor="middle" class="sm">眼鏡、手機、手持夾爪</text>
<rect x="190" y="14" width="160" height="62" rx="10" fill="#1c2330" stroke="#58c4dd" stroke-width="1.5"/>
<text x="270" y="41" text-anchor="middle" class="hd">變成機器人資料</text><text x="270" y="62" text-anchor="middle" class="sm">動作轉換、畫面處理</text>
<rect x="370" y="14" width="160" height="62" rx="10" fill="#1c2330" stroke="#58c4dd" stroke-width="1.5"/>
<text x="450" y="41" text-anchor="middle" class="hd">訓練策略</text><text x="450" y="62" text-anchor="middle" class="sm">從零訓練，或微調 VLA</text>
<rect x="550" y="14" width="160" height="62" rx="10" fill="#1c2330" stroke="#f4d345" stroke-width="1.5"/>
<text x="630" y="41" text-anchor="middle" class="hd">上機前先考試</text><text x="630" y="62" text-anchor="middle" class="sm">物理模擬、影片世界模型</text>
<rect x="730" y="14" width="160" height="62" rx="10" fill="#1c2330" stroke="#83c167" stroke-width="1.5"/>
<text x="810" y="41" text-anchor="middle" class="hd">上機，越用越好</text><text x="810" y="62" text-anchor="middle" class="sm">人為介入、強化學習</text>
<path d="M172 45 H186" stroke="#6e7681" stroke-width="1.6" marker-end="url(#map-ah)"/><path d="M352 45 H366" stroke="#6e7681" stroke-width="1.6" marker-end="url(#map-ah)"/>
<path d="M532 45 H546" stroke="#6e7681" stroke-width="1.6" marker-end="url(#map-ah)"/><path d="M712 45 H726" stroke="#6e7681" stroke-width="1.6" marker-end="url(#map-ah)"/>
</g>
<g>
<path d="M10 92 V98 H170 V92" fill="none" stroke="#5cd0b3" stroke-width="1.5"/>
<text x="90" y="120" text-anchor="middle" class="lab" style="fill:#5cd0b3;font-weight:700">§4 不靠遙操作蒐集</text>
<text x="90" y="142" text-anchor="middle" class="sm">RoboPocket</text><text x="90" y="160" text-anchor="middle" class="sm">FeasibleCap</text><text x="90" y="178" text-anchor="middle" class="sm">Zero2Skill</text>
<path d="M190 92 V98 H530 V92" fill="none" stroke="#58c4dd" stroke-width="1.5"/>
<text x="360" y="120" text-anchor="middle" class="lab" style="fill:#58c4dd;font-weight:700">§2 人做的示範，機器人為什麼學不到？</text>
<text x="360" y="142" text-anchor="middle" class="sm">第一人稱影片綜述 · HumanEgo · EgoEngine · Ego2Robot</text>
<text x="360" y="160" text-anchor="middle" class="sm">EgoScale · LAPT-Scale · CapPro</text>
<path d="M550 92 V98 H710 V92" fill="none" stroke="#f4d345" stroke-width="1.5"/>
<text x="630" y="120" text-anchor="middle" class="lab" style="fill:#f4d345;font-weight:700">§3 模擬能信嗎？</text>
<text x="630" y="142" text-anchor="middle" class="sm">SimFoundry · TwinScaler</text><text x="630" y="160" text-anchor="middle" class="sm">R2S-Eval · RoboWorld</text><text x="630" y="178" text-anchor="middle" class="sm">Video World Model Eval</text>
<path d="M730 92 V98 H890 V92" fill="none" stroke="#83c167" stroke-width="1.5"/>
<text x="810" y="120" text-anchor="middle" class="lab" style="fill:#83c167;font-weight:700">§5 上線後怎麼變好？</text>
<text x="810" y="142" text-anchor="middle" class="sm">EXPO-FT</text><text x="810" y="160" text-anchor="middle" class="sm">LWD</text>
</g>
<g>
<rect x="10" y="206" width="880" height="92" rx="10" fill="rgba(255,166,87,.06)" stroke="#ffa657" stroke-width="1.5" stroke-dasharray="6 5"/>
<text x="450" y="236" text-anchor="middle" class="lab" style="fill:#ffa657;font-weight:700">§6 顆粒食材與工具：上面每一關都更難</text>
<text x="450" y="260" text-anchor="middle" class="sm">模擬不準、位置要更精、接觸看不見</text>
<text x="450" y="282" text-anchor="middle" class="sm">Gotta Scoop &#39;Em All · Soft Conical Scooping · SwapBot</text>
</g>
</svg></div>
<figcaption><b>本站繪圖</b>二十篇論文各自在回答這條鏈上的哪一段。顏色對應本頁五節；橘色虛線框是橫跨每一關的難題。</figcaption>
</figure>
'''

SECTIONS = [
    dict(id='human', tag='§2 人類影片', title='人做的示範，機器人為什麼學不到？',
         sub='三道關卡：位置量不準、畫面不一樣、動作不能照搬',
         papers=['2611.13610', '2605.24934', '2606.12604', '2608.02580', '2602.16710', '2610.13732', '2610.19746'],
         html='''
<p>人類示範最吸引人的地方是便宜。HumanEgo 記錄到，同一個動作人戴著眼鏡做一遍是 30 到 40 秒，遙操作機器人要 60 到 70 秒，而且不必佔用機器人。問題是影片不能直接拿來訓練，中間隔著三道關卡。</p>

<h3>第一關：相機量得到方向，量不到距離</h3>
<p>從第一人稱影片要先算出「手在空間中的哪裡」。只用一台相機時，這件事在一個方向上特別不準。</p>
{{W:ray}}
<p>HumanEgo 把這件事量了出來。它原本用 Aria 眼鏡的雙眼追蹤；換成三種單眼的手部追蹤模型重新訓練，實機成功率是 95% → 45% → 32.5% → 0%。作者量到單眼模型沿深度方向有 5 到 11 公分的系統性偏移，而且指出誤差大小不是唯一因素：把偏移對齊之後，WiLoR 與 HaMeR 的誤差同為 1.4 公分（MediaPipe 2.2 公分），WiLoR 勝在軌跡平滑得多；MediaPipe 則是偵測率只有 66.5%。</p>
<div class="callout blue"><span class="tag">這一關怎麼繞</span>不追手，改追拿在手上的工具或夾爪。RoboPocket 把手機裝在手持夾爪上；把它固定在機器人末端、對照機器人運動學來量，單機追蹤誤差是 2.8 公釐、0.4°（§4）。EgoScale 用到的精確資料，則來自 Vive 追蹤器、Manus 手套與 Apple Vision Pro。</div>

<h3>第二關：訓練時看到人的手臂，上場時看到機器人</h3>
<p>直覺的解法是把畫面修到一樣：擦掉人的手臂、貼上機器人。HumanEgo 的消融把這個直覺拆開來測，結果出乎意料。</p>
{{W:views}}
<p>畫面完全一致也只到 32.5%；在原始的人類畫面之外，再把「手和每個物體之間的相對位置與姿態」當成額外輸入，就到 85%（只給位姿、完全不給畫面是 75%）。這批論文裡的綜述（arXiv 2611.13610）也分開提醒：修補可能改動被操作的物體與接觸區域，算繪出來的影像可能和部署時看到的不一樣。</p>

<h3>第三關：動作不能照搬</h3>
<p>EgoEngine 把人類影片轉成靈巧手的示範，轉換分兩支：一支修畫面，一支在模擬裡把動作修到機器人真的做得出來。四個任務的平均成功率（0 到 1）：直接用人類影片 0.03，只修畫面 0.05，只修動作 0.43，兩者都做 0.51。本站的讀法：<em>動作修對了，才輪得到畫面。</em></p>
<p>平行夾爪的對應問題比較單純，但一樣存在：人手辦得到的路徑，手臂的關節不一定跟得上（§4 的動畫）。</p>

<h3>砸大資料的路線：有效，但門檻很高</h3>
<p>另一派把上千到上萬小時的人類影片拿來預訓練大模型，再用機器人資料對齊與微調（其中 Ego2Robot 仍先把影片轉成機器人資料）。</p>
<div class="tablewrap"><table>
<tr><th>論文</th><th>人類影片</th><th>還需要的機器人資料</th><th>算力</th><th>得到什麼</th></tr>
<tr><td>EgoScale</td><td class="num">20,854 小時</td><td>對齊階段約 4 小時，每任務 100 條遙操作（捲襯衫 20 條）</td><td>256 張 GB200</td><td>平均任務完成度：1 千小時預訓練 0.30，2 萬小時 0.71（靈巧手）</td></tr>
<tr><td>LAPT-Scale</td><td class="num">5.1K 小時（策略預訓練）</td><td>對齊 250 小時，每任務 50 或 200 筆</td><td>32 張 H200：訓練潛在動作模型 4,938 GPU 小時、標註影片 1,700 GPU 小時，策略訓練兩階段另計 93 小時</td><td>真機三任務平均：不用人類影片 55.0%，5K 小時 85.0%</td></tr>
<tr><td>Ego2Robot</td><td class="num">約 1,940 小時，轉成 18,561 小時</td><td>預訓練約 6,565 小時，真機每任務 20 條</td><td>8 張 A100</td><td>RoboTwin Randomized：純機器人 50.9%；轉換資料與機器人資料 1:1 混合 53.5%，3:1 混合 49.2%（低於純機器人）</td></tr>
</table></div>
<p>三篇都沒有回答同一個問題：<strong>把同樣的力氣拿去多收遙操作資料，會不會更好？</strong> LAPT-Scale 最接近的對照是把只用機器人資料的模型訓練得更久，結果 53.3%，沒有變好；但那是加算力，不是加資料。</p>

<h3>新任務不再訓練，把影片當提示</h3>
<p>CapPro 走第三條路：先用 13 個來源任務的機器人軌跡和人類影片微調 π<sub>0.5</sub>；之後遇到沒看過的任務不再訓練，只在執行前看一段人做這個任務的影片。模擬中 26 個沒看過的任務，不看影片的基準模型平均成功率 10.5%，CapPro 是 29.5%（拿全部 39 個任務的機器人資料訓練的全監督 π<sub>0.5</sub> 是 48.7%）。本站認為它的對照設計值得借用：給<strong>錯的</strong>影片時只剩 8.0%，比不看影片的基準模型還低，作者的解讀是，影片要和任務對得上才有用。代價是它建立在 13 個來源任務、每個 550 條模擬機器人軌跡之上。</p>

<div class="callout green"><span class="tag">拿人類資料和同量遙操作直接比過的</span>七篇裡只有兩篇。HumanEgo（放麵包任務）：同樣 30 分鐘蒐集時間、同一個模型架構，用遙操作資料 65%，用人類影片 95%。它在附錄還測了混合：總時間固定 30 分鐘，人類資料占 25%／50%／75% 時是 72.5%／77.5%／90%，都比全遙操作好，也都不如全用人類影片。EgoEngine：同樣示範數量，只用遙操作的四個任務是 0.80／0.80／0.70／0.25，只用轉換資料是 0.40／0.35／0.70／0.60；遙操作贏兩項、一項打平，轉換資料只贏 Hammer 一項。EgoEngine 沒有測混合。</div>
'''),
    dict(id='sim', tag='§3 模擬評估', title='模擬裡的成功率，能信嗎？',
         sub='名次比較可信；成功率要先花力氣校準才對得上',
         papers=['2606.28276', '2611.41005', '2609.03276', '2607.01060', '2511.11520'],
         html='''
<p>每訓練出一個模型就上實機測幾十次，又慢又傷設備。如果有一份模擬的工作站能先篩掉差的，只把最好的送上機，迭代會快很多。前提是模擬說的要算數。</p>
{{W:corr}}
<p>SimFoundry 在 7 個任務上報告平均 Pearson 0.911、MMRV 0.018，每個任務各跑 25 次。要注意每個任務的相關係數只用 3 個或 5 個策略算出來，動畫最後一步可以體會這有多敏感。</p>

<h3>要讓模擬的名次可信，論文做了哪些事</h3>
<div class="tablewrap"><table>
<tr><th></th><th>SimFoundry</th><th>TwinScaler</th><th>R2S-Eval</th></tr>
<tr><td>場景外觀</td><td>一段手機影片重建物件網格與背景</td><td>用多視角示範影片最佳化物件尺寸、位置、顏色，背景用 3DGS</td><td>物件 3D 掃描後放進 Isaac Lab-Arena</td></tr>
<tr><td>物件物理</td><td>質量與摩擦由 VLM 估計，沒有辨識</td><td>先校正控制器，再重播實機動作、以粒子群最佳化擬合物理參數（重播成功率 94.38%）</td><td>沒有辨識物理（摩擦用 Isaac Lab 預設值）；重播只用來校準物件的初始位姿</td></tr>
<tr><td>放進模擬的策略</td><td>實機上的同一個策略</td><td>同一個 π<sub>0.5</sub> 架構，用七種訓練集（真實或合成）各訓練一份</td><td>用實機軌跡的模擬重播另外訓練一份</td></tr>
<tr><td>目標工作站的實機資料</td><td>建場景只用一段手機影片；受評策略中有三個以每任務 50 筆示範微調</td><td>每任務 10 筆示範</td><td>每任務約 500 條軌跡</td></tr>
<tr><td>報告的一致程度</td><td>Pearson 0.911（每任務 3 或 5 個策略）</td><td>28 組成功率（每組是 8 個任務的平均）Pearson 0.983，平均絕對誤差 3.40%；基準方法也有 0.905 到 0.923</td><td>成功率平均絕對差 2.13 個百分點，名次相同</td></tr>
</table></div>
<p>三篇裡有兩篇連成功率的數字也對得上（TwinScaler 平均絕對誤差 3.40%，R2S-Eval 平均絕對差 2.13 個百分點），但都花了力氣：前者辨識物理、取 8 個任務的平均，後者每任務用約 500 條軌跡另外訓練一份模擬版的策略。沒有做這些的 SimFoundry，模擬成功率常遠低於實機，對得上的只有名次。</p>
<p>TwinScaler 的消融說明物理辨識值多少：拿掉它、改用 VLM 猜的參數，模擬裡重播實機動作的成功率從 94.38% 掉到 78.75%，訓練出來的策略在實機從 77.19% 掉到 68.13%。本站認為這也給了一個便宜的檢查方法：<em>把錄好的實機動作放進模擬重播，看物件的結果一不一樣。</em></p>
<p>TwinScaler 還做了等量比較（分布內的測試）：由每任務 10 筆真實示範合成出 50 筆示範，訓練後實機成功率 57.19%；50 筆真實示範是 59.06%。</p>

<h3>不建物理模擬，改用影片生成模型？</h3>
<p>另一個想法是讓影片模型直接「想像」策略執行的畫面，再由 VLM 判定成敗。RoboWorld 對 8 個策略的評分，和 RoboArena 實機排行榜的 Pearson 是 0.989。聽起來可以跳過物理建模，但讀完全文有三個但書：</p>
<ul>
<li><strong>兩篇都建立在同型機器人的大型資料集上；本站在全文裡沒有找到小資料的結果。</strong>RoboWorld 的世界模型用 DROID 訓練，測試也在同一種平台。Video World Model Eval（NVIDIA 的那篇）在 Bridge 資料之外另收 300 條軌跡；訓練資料若不含其他策略的執行紀錄（含失敗），RoboMimic 模擬中 Square 任務的相關係數從 0.847 掉到 0.505。</li>
<li><strong>作者自己點名接觸是弱點。</strong>機器人碰到物件後，物件可能崩解或變形；兩篇都沒有報告可變形物或顆粒的結果（RoboWorld 沒有列出任務清單；Video World Model Eval 的實機任務是舉起鍋子、蘿蔔、茄子、杯子，材質沒有說明）。</li>
<li><strong>「真實成功率」不一定是真機。</strong>Video World Model Eval 的 0.833 到 0.879 是和 RoboMimic 模擬器比；Bridge 實機只在圖裡顯示正相關，正文沒有數字。</li>
</ul>
<div class="callout blue"><span class="tag">現在就能借用的</span>評分方式本身。RoboWorld 把「成功／失敗」換成 0 到 5 分的進度量表，和真實排名的 Spearman 從 0.922 升到 0.970。R2S-Eval 讓 VLM 兩兩比較影片再排名。本站認為這兩種評分方式也能用在實機錄下來的影片上，但本站在兩篇全文裡沒有找到實機影片上的驗證。另外 VLM 評審偏寬鬆（RoboWorld 的人工比對高約一分），判定成敗的準確率在 Video World Model Eval 只有 65% 到 80%，人工標記仍要留著當基準。</div>
'''),
    dict(id='collect', tag='§4 蒐集', title='不用遙操作，也能蒐集資料嗎？',
         sub='把相機裝在工具上，錄的當下就檢查',
         papers=['2603.05504', '2603.07580', '2607.14047'],
         html='''
<p>§2 的兩個難題（位置量不準、畫面不一樣），有一個硬體解法可以一次處理：人手上拿一支和機器人夾爪同外形的手持夾爪，相機（手機）裝在夾爪上；RoboPocket 在機器人夾爪上也裝 iPhone，用同一個 App 串流畫面。位置由這台相機自己的定位算出來，兩邊的畫面也因此接近。要注意手持夾爪只近似機器人的接觸行為，這一節的論文也沒有量兩邊畫面差多少。剩下的問題是：人手很靈活，錄出來的動作機器人做不做得到？</p>
{{W:elbow}}
<p>FeasibleCap 沒有訓練任何策略，只量「錄下來的軌跡在機器人上重播會不會成功」。夾取放置的軌跡裡，沒有提示時平均 83.1% 的畫格違反至少一項可行性條件，有提示時 14.1%。這個比例不等於失敗率：沒有提示的夾取放置仍有 8/10 重播成功。可行性是對著使用者在 AR 裡放的虛擬機器人基座算的，重播時軌跡則改以機器人當下的末端位置為起點。它的檢查全部在 iPhone 上執行，每格平均約 0.3 毫秒（最差約 5.8 毫秒），不需要外接電腦；本站認為離線拿來篩已經錄好的示範也可以。</p>

<h3>連「策略哪裡弱」都在手機上看</h3>
<p>RoboPocket 多做一步：把目前策略預測的軌跡用 AR 疊在手機畫面上。使用者看到軌跡走歪的地方，就當場錄一段修正；伺服器每 100 步推一次新權重。收集修正的過程不用機器人（評估仍在實機上）。在積木分類任務上，從 100 筆基礎示範出發、同樣收 50 筆修正，它的標準化分數是 0.91，在機器人上做 DAgger 是 0.88（各 20 次實機評估）；每筆修正的時間從 91.5 秒降到 55.7 秒。</p>
<p>作者自己寫的限制很重要：只看運動軌跡，看不出由力、摩擦或柔順性造成的失敗。另外（本站觀察），論文描述的策略輸入只有夾爪上的手機相機，沒有固定視角的相機。</p>

<h3>讓機器人自己收？</h3>
<p>Zero2Skill 用代理人程式自動執行、自動檢查、自動重來；人在遠端：開始前確認計畫，之後只在重試次數用完時用文字糾正，少數情況要到現場復原場景。收 50 筆有效示範，人力時間 4.8 分鐘，遙操作是 30.0 分鐘；兩種資料訓練出來的策略，在單一任務、各 20 次試驗中的成功率都是 80.0%，作者自己說這還不足以證明兩種資料等價。總耗時反而較長（53.0 對 35.0 分鐘）。作者說它還不適合複雜的靈巧任務；本站的讀法是，自動執行的部分是固定的夾取放置流程，只適用於傳統抓取已經做得到的任務。</p>
'''),
    dict(id='deploy', tag='§5 部署後', title='上線之後，怎麼越用越好？',
         sub='模仿學習的天花板，和兩種把它頂上去的資料',
         papers=['2605.25477', '2605.00416'],
         html='''
<p>只靠示範訓練出來的策略，離穩定還有一段。EXPO-FT 的八個任務裡，只模仿的平均是 30 次成功 20.5 次；LWD 的只模仿平均分數是 0.76（評分表給的分數，不是成功率）。剩下的部分，要靠策略自己上場之後產生的資料來補。</p>
{{W:snowball}}
<p>EXPO-FT 的八個任務各訓練一個專用策略，都在單一機器人上做。起點是用 10 到 40 條遙操作示範微調過的 π<sub>0.5</sub>；之後在實機上邊做邊學，平均 19.1 分鐘的線上資料後，八個任務都是 30 次成功 30 次。對照組裡，只模仿（SFT）平均 20.5 次；用人為介入加上原有示範繼續做模仿學習（HG-DAgger）平均 22.1 次，其中 Pool Shot 與 Route I 兩項反而比只模仿還低。在 Cube Pick 與 Egg Flip 兩項的消融裡，沒有人為介入也到得了 30 次，但需要明顯更多的線上步數；作者據此指出，進步不是來自多出來的人為監督。</p>
<div class="callout blue"><span class="tag">真正的成本藏在這裡</span>EXPO-FT 這類線上強化學習，另外需要兩樣東西：<strong>自動判定成功</strong>，和<strong>每一回合結束後把場景恢復原狀</strong>。EXPO-FT 的成功判定是用規則寫的（作者說準確率超過 95%）。重置依任務而定：舀糖果、翻蛋由機器人自行回到起始姿態，只在糖果太少、灑出太多或蛋掉出鍋外時由人處理；Route I／II 與 Pool Shot 每回合都由人重置。作者把人工重置列為規模化時的負擔。</div>

<h3>十六台機器人一起學</h3>
<p>LWD（Learning While Deploying）把同樣的想法放大到機隊：16 台雙臂機器人同時執行 8 個任務，自主執行與人為介入的資料匯到同一個學習器。平均分數 0.95（只做離線強化學習、還沒上線時已有 0.88），同樣線上預算的 HG-DAgger 是 0.85。差距集中在 3 到 5 分鐘的長任務；短的上架任務上，除了純模仿以外的方法都接近滿分。</p>
<p>兩個讀數字時要注意的地方：長任務的分數是人工依評分表給的，含 0.5 的部分分數，不是成功率；它的離線資料有 652.5 小時，其中約三分之一標為失敗，多數是人刻意探索失敗情境的 play 資料（187.9 小時），策略自己失敗的執行是 39.2 小時。LWD 的行為複製基線用不上這些失敗資料，強化學習用得上。</p>
'''),
    dict(id='granular', tag='§6 顆粒與工具', title='米粒、堅果這類顆粒，怎麼辦？',
         sub='這批論文裡沒有人把顆粒模擬校準到準；做法都是繞過去',
         papers=['gottascoop', '2604.05531', '2610.40646'],
         html='''
<p>前面每一關，換成顆粒狀的食材都更難：模擬算不準，位置要更精，而且關鍵的接觸發生在工具底下，相機看不到。這一節的三篇各繞了一條路。</p>
{{W:cotrain}}
<p>Gotta Scoop &#39;Em All 的模擬把堅果當成剛體球，除了隨機化摩擦、大小、數量以外沒有對真實材料做校準。作者直接寫明：只用模擬訓練的模型，會一致地高估每個動作的效果。本站的歸納：它的解法不是把模擬做準，而是混進 50 筆實機資料。只用實機資料訓練的模型，增加實機樣本後預測誤差很快就停滯（只在杏仁、一種容器、一種動作的設定下量過，數值只在圖中）。</p>

<h3>只拿模擬來搜尋幾個參數</h3>
<p>Soft Conical Scooping 更省：不學任何模型，只在 MuJoCo 裡用演化演算法找出一條舀取軌跡的 5 個參數，然後原封不動拿到實機。模擬裡 10 顆球舀到 10 顆，實機平均 7.9 顆。同一條軌跡拿去舀 50 公克生米，實機平均舀到 48.25 公克；但軌跡只在模擬的 10 顆球任務上最佳化，論文沒有提到在模擬裡放過米。</p>

<h3>看不到的接觸，用摸的</h3>
<p>SwapBot 在可更換的家用工具（刀、刷子、夾子、筷子）上貼低成本的觸覺感測片。煎豆腐全流程（刷醬、夾取、切）的成功率，只用相機是 35%，加上觸覺是 60%。作者指出示範越少時觸覺的幫助越明顯：刷醬只用 20 筆示範時，只用相機 0.00，加觸覺 0.40；但切豆腐只用 20 筆時兩者都是 0.10。它沒有模擬，也沒有顆粒食材；資料全部是遙操作，遙操作時追的是工具而不是手。</p>

<div class="callout red"><span class="tag">本站在二十篇裡沒找到的事</span>在模擬裡校準或分析米粒大小的顆粒。Gotta Scoop &#39;Em All 明說沒測玉米和米；Soft Conical Scooping 的米只在實機測；§3 的論文報告的是桌面上的剛體與關節物件（TwinScaler 另有可變形物），沒有顆粒。最接近的是 Ego2Robot 的模擬評測裡有一項收集咖啡豆的任務，但論文沒有單獨分析這一項。</div>
'''),
]

PAGE = '''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>從人類示範到上機：20 篇論文對讀 — 繁中圖解</title>
<meta name="description" content="人戴著相機做一遍，機器人就學會，這條路走到哪了？20 篇機器人學習論文全文對讀，依五個問題整理：人類影片怎麼變成機器人資料、模擬成功率能不能信、不靠遙操作怎麼蒐集、上線後怎麼變好、顆粒食材怎麼辦。6 個可操作的動畫圖解，每個數字附原文行號。">
<style>{{STYLE}}
</style>
</head>
<body>

<header>
  <div class="wrap">
    <div class="eyebrow">Robotics · Papers × 20 · 主題對讀 · 繁中圖解</div>
    <h1>從人類示範到上機：20 篇論文對讀</h1>
    <p class="subtitle">人戴著相機做一遍，機器人就學會。這條路現在走到哪了？把 19 篇 arXiv 論文（2025 年 11 月到 2026 年 11 月）和一篇放在作者網站、沒有標日期的稿件全文讀完，依五個問題排在一起看，並用 6 個可以動手操作的動畫把關鍵觀念畫出來。</p>
    <div class="meta">
      讀法：每篇的全文連同附在裡面的附錄逐行讀過（Video World Model Eval 的附錄放在專案網站、不在 arXiv 全文內，沒有讀到）；每個數字都附原文行號與英文原句，引文以程式比對過原文（一篇雙欄 PDF 的 4 條改以人工核對）<br>
      標「本站」的是我們的計算或看法，不是論文的主張；動畫裡標「示意」的數字不是論文數據<br>
      原圖只轉載創用 CC 授權的論文，其餘改用本站自繪圖並連回原文；影片皆為各論文作者製作，本站只嵌入、不轉存<br>
      最後更新：2026-12-08
    </div>
  </div>
</header>

<main>
<div class="wrap">

<section id="quick">
  <h2><span class="num">§0</span>30 秒速覽</h2>
  <p class="sec-sub">五個數字，各對應一個問題</p>
  <div class="cards">
    <div class="kcard c3">
      <div class="big">95<small> → 45%</small></div>
      <div class="lbl">HumanEgo 把雙眼手部追蹤換成最好的單眼模型，實機成功率的變化。單眼沿深度方向有 5 到 11 公分的系統性偏移（§2）</div>
    </div>
    <div class="kcard">
      <div class="big">32.5<small> → 85%</small></div>
      <div class="lbl">同一篇（澆花任務）：訓練畫面和上場畫面完全一致、但沒有位姿輸入時只有 32.5%；在原始人類畫面之外再加上手與物體的相對位姿，就到 85%（§2）</div>
    </div>
    <div class="kcard c2">
      <div class="big">r = 0.883</div>
      <div class="lbl">SimFoundry 一個任務：三個策略實機 100／100／40%，模擬只有 34／64／0%，相關係數仍然很高。這個例子裡，模擬給對的是名次（§3）</div>
    </div>
    <div class="kcard c1">
      <div class="big">22<small> → 28 → 30</small></div>
      <div class="lbl">EXPO-FT 舀糖果任務 30 次中的成功次數：只模仿、加人為介入、再加強化學習。線上資料 20 分鐘；八個任務平均是 20.5 → 22.1 → 30（§5）</div>
    </div>
    <div class="kcard c2">
      <div class="big">2,500<small> + 50</small></div>
      <div class="lbl">Gotta Scoop &#39;Em All 的訓練資料：2,500 筆粗糙模擬加 50 筆實機，舀堅果的量比只用其中一種都多（§6）</div>
    </div>
  </div>
  <div class="callout">
    <span class="tag">一句話總結（本站歸納）</span>
    二十篇放在一起，卡住的地方很一致。人類影片給得了「該往哪裡動」；只靠一般的單眼影片，給不了準確的 3D 位置與接觸。模擬比較穩定給得出的是名次；成功率要對得上，得先花力氣校準。多數論文裡，最後把成功率推上去的仍是機器人自己身上的資料，或是用和機器人同一套夾爪與相機錄下的資料。有兩個案例是人類影片把成功率明顯推高，各有代價：HumanEgo 的純人類影片在它的任務上贏過遙操作，靠的是雙眼眼鏡的精確追蹤；LAPT-Scale 加入 5 千小時人類影片後成功率從 55.0% 升到 85.0%，靠的是大量算力，而且仍要機器人資料打底。進步在於，越來越多方法讓機器人這一側的資料變便宜：手持夾爪、錄的當下檢查、人為介入、自動判定成功。
  </div>
</section>

<section id="map">
  <h2><span class="num">§1</span>地圖：一條鏈，五個問題</h2>
  <p class="sec-sub">先看每一篇在回答哪一段，再往下讀</p>
  {{MAP}}
  <p class="note2"><strong>先認幾個縮寫</strong>（本頁會反覆出現）</p>
  <ul class="gloss">
    <li><b>VLA</b>　視覺－語言－動作模型：吃影像與文字指令、直接輸出機器人動作的大模型（π<sub>0.5</sub>、GR00T 都是）</li>
    <li><b>VLM</b>　視覺語言模型；本頁多半拿它當評審或估參數</li>
    <li><b>SFT</b>　監督式微調，也就是只模仿示範</li>
    <li><b>DAgger</b>　把策略自己走到的狀態交給專家標上正確動作，再加回訓練的模仿學習</li>
    <li><b>HG-DAgger</b>　DAgger 的變形：策略快出錯時人直接接手，把接手的那段加回訓練</li>
    <li><b>LoRA</b>　只訓練少量附加參數的微調法</li>
    <li><b>ICT</b>　HumanEgo 的輸入表示：手與每個物體之間的相對位姿（§2）</li>
    <li><b>MMRV</b>　模擬把名次排錯時的平均代價（§3 動畫第 4 步）</li>
    <li><b>3DGS</b>　3D Gaussian Splatting，用照片重建可算繪場景的方法</li>
    <li><b>AR</b>　擴增實境</li>
  </ul>
  <div class="qgrid">
    <div class="qcard"><div class="qn">§2 · 7 篇</div><h3>人做的示範，機器人為什麼學不到？</h3><p>位置量不準、畫面不一樣、動作不能照搬。大資料預訓練有效但門檻高。</p><a href="#human">往下讀 →</a></div>
    <div class="qcard"><div class="qn">§3 · 5 篇</div><h3>模擬裡的成功率，能信嗎？</h3><p>名次比較可信。外觀重建是基本，辨識物理能再提高一致性；影片世界模型還繞不過接觸。</p><a href="#sim">往下讀 →</a></div>
    <div class="qcard"><div class="qn">§4 · 3 篇</div><h3>不用遙操作，也能蒐集資料嗎？</h3><p>相機裝在工具上，錄的當下檢查機器人做不做得到。</p><a href="#collect">往下讀 →</a></div>
    <div class="qcard"><div class="qn">§5 · 2 篇</div><h3>上線之後，怎麼越用越好？</h3><p>強化學習把示範策略推到頂，人為介入讓它學得更快；代價是成功判定與重置。</p><a href="#deploy">往下讀 →</a></div>
    <div class="qcard"><div class="qn">§6 · 3 篇</div><h3>米粒、堅果這類顆粒，怎麼辦？</h3><p>這批論文裡沒有人把顆粒模擬校準到準。做法是粗模擬加少量實機資料，或只用模擬搜尋幾個軌跡參數；觸覺有幫助，但還沒在顆粒上測過。</p><a href="#granular">往下讀 →</a></div>
  </div>
</section>

{{SECTIONS}}

<section id="compare">
  <h2><span class="num">§7</span>二十篇放在一張表</h2>
  <p class="sec-sub">誰用什麼手、多少資料、多少算力、有沒有做對照、有沒有釋出</p>
  <p>「機器人資料基準」一欄指的是：論文有沒有拿「只用機器人資料」或「同樣數量、同樣時間的機器人資料」的結果當基準。細節在各篇卡片裡。表格可以左右捲動。</p>
  {{COMPARE}}
</section>

<section id="verify">
  <h2><span class="num">§8</span>查證筆記：只看摘要會誤會的九件事</h2>
  <p class="sec-sub">本站第一次整理這批論文時只看了搜尋摘要，讀完全文後改掉的地方</p>
  <ol>
    <li><strong>RoboWorld 的 0.989 不是逐回合對上實測。</strong>它對上的是 RoboArena 實機排行榜的策略總分，只有 8 個策略，而且世界模型就是用同一種平台的 DROID 資料訓練的。</li>
    <li><strong>Video World Model Eval（NVIDIA）的「真實成功率」是模擬器。</strong>0.833 到 0.879 比的是 RoboMimic；實機 Bridge 任務只在圖中呈現正相關。</li>
    <li><strong>R2S-Eval 的 0.978 是 VLM 偏好分數對實機成功率。</strong>模擬裡跑的是用模擬資料另外訓練的策略副本，不是實機上的同一個模型。</li>
    <li><strong>SimFoundry 的 0.911 是各任務相關係數的平均，每個只用 3 或 5 個策略。</strong>物件的質量與摩擦來自 VLM 的估計，沒有做物理辨識。</li>
    <li><strong>LWD 的 0.95 不是純成功率。</strong>長任務由人工依評分表給分，含 0.5 的部分分數。</li>
    <li><strong>EgoScale 的 log-linear 規律量的是預測人類動作的驗證損失，</strong>不是機器人的成功率。</li>
    <li><strong>CapPro 的「一段影片」建立在 7,150 條機器人軌跡和預訓練的 π<sub>0.5</sub> 之上，</strong>不是小資料方法。</li>
    <li><strong>HumanEgo 標題的「minutes」是每個任務 30 分鐘（45 條示範），</strong>而且結果依賴 Aria 眼鏡的雙眼手部追蹤。</li>
    <li><strong>Zero2Skill 的「自主」是固定的夾取放置流程，</strong>文字糾正改的是收集規則，不直接進入訓練資料。</li>
  </ol>
</section>

<section id="takeaway">
  <h2><span class="num">§9</span>重點筆記（本站觀點）</h2>
  <p class="sec-sub">假設你是只有一個工作站、平行夾爪、每個任務幾十筆示範的小團隊</p>
  <div class="verdict">
    <div class="tag">七件可以先做的事，依成本由低到高</div>
    <ol>
      <li><strong>從今天起留下每一次實機執行，連同成功或失敗的標記。</strong>LWD 的離線資料約三分之一標為失敗（失敗的執行，加上人刻意探索失敗情境的資料）；Video World Model Eval 的訓練資料少了策略執行紀錄，模擬中較難任務的相關係數約降四成。這些資料現在不用，之後的強化學習與世界模型路線都用得上。</li>
      <li><strong>先確認轉換後的動作機器人做得出來，再處理畫面。</strong>EgoEngine（靈巧手）：只修畫面 0.05，只修動作 0.43。</li>
      <li><strong>錄的時候或錄完之後，逐格檢查機器人做不做得到。</strong>FeasibleCap 的檢查全部在手機上執行。論文說求解器可處理六軸與七軸，但實驗只用七軸手臂；本站建議用在六軸手臂時，另外檢查 IK 多解之間的跳解。</li>
      <li><strong>追工具或物體，不要追手。</strong>單眼追手的深度誤差是公分級（HumanEgo）；裝在工具上的相機是公釐級（RoboPocket）。</li>
      <li><strong>讓兩邊畫面一致，並且把 3D 相對位姿直接給策略。</strong>HumanEgo 的數字顯示後者比前者重要得多。</li>
      <li><strong>模擬先拿來排名，而且先做重播檢查。</strong>把實機動作放進模擬重播，物件結果一致了再相信它。比較策略時每個至少跑約 25 次；成功率的絕對數字，等校準過再看。</li>
      <li><strong>加人類資料時，一定做對照。</strong>同一個模型比較加與不加；有餘力再和同量的遙操作比。這批人類影片論文裡，只有兩篇拿人類資料和同量遙操作比過；這兩篇之中，混合的版本只有 HumanEgo 在單一任務上測過（總時間固定 30 分鐘，混入人類資料都比全遙操作好）。</li>
    </ol>
  </div>
  <p>顆粒食材目前沒有現成解法。讀到最接近的線索有三條：粗糙模擬加幾十筆實機資料共同訓練（沒測米粒）；只用模擬搜尋幾個軌跡參數（實機舀米有結果，但模擬裡沒有米）；工具上加觸覺（沒測顆粒）。</p>
</section>

</div>
</main>

<footer>
  <div class="wrap">
    本頁涵蓋的 20 篇：arXiv 2611.13610、2605.24934、2606.12604、2608.02580、2602.16710、2610.13732、2610.19746、2606.28276、2611.41005、2609.03276、2607.01060、2511.11520、2603.05504、2603.07580、2607.14047、2605.25477、2605.00416、2604.05531、2610.40646，以及 Gotta Scoop &#39;Em All（作者網站 PDF）。各篇連結與授權見卡片。<br>
    原圖只取自創用 CC 授權的 9 篇，僅縮放與轉檔，版權歸原作者；流程圖、長條圖、地圖與 6 個動畫為本站自繪 · <a href="../index.html">← 回 Research 首頁</a>
  </div>
</footer>

<script src="widgets.js" defer></script>
<script src="../assets/readnav.js" defer></script>
</body>
</html>
'''.replace('{{MAP}}', MAP_SVG)
