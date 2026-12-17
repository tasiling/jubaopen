"""風聲瀏覽器測試共用：從等待區一路按到選角色頁、按到牌桌。"""
def to_pick(ps, ms=9000):
    for p in ps: p.wait_for_selector('[data-a="x.ready"]', timeout=ms)
    for p in ps: p.click('[data-a="x.ready"]')
    for p in ps: p.wait_for_selector('[data-a="x.seen"]', timeout=ms); p.click('[data-a="x.seen"]'); p.wait_for_selector(".fs-pick", timeout=ms)
def pick(ps):
    for p in ps: p.click(".fs-pick")
def close_intro(ps, ms=9000):
    for p in ps: p.wait_for_selector(".fs-intro", timeout=ms); p.click('[data-a="x.introOk"]')
