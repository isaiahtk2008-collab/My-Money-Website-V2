# Shared steps for the finder screen tests.
def sign_up(pg, a, username='', password='my-own-password-1'):
    """The one-screen sign-up, then Skip for now on the setup screen (the tour is tested in ui-finder-onboarding.py)."""
    pg.wait_for_selector('#fid'); pg.get_by_role('tab', name='Sign up').click()
    pg.fill('#inv', a['inviteCode'])
    if username: pg.fill('#un', username)
    pg.fill('#pw', password); pg.check('#cons')
    pg.get_by_role('button', name='Create account').click()
    pg.get_by_role('button', name='Skip for now').click()

def open_tab(pg, name):
    """Click a tab; on a phone some sit under More."""
    tab = pg.get_by_role('tab', name=name)
    more = pg.locator('.tab.more')
    pg.locator('[role=tab]').first.wait_for()
    if not tab.first.is_visible() and more.first.is_visible(): more.first.click()
    tab.first.click()

def open_scout(pg, owed=True):
    """Payouts screen: open the (closed by default) Scouts card if needed, then open a scout tile. owed=True opens the first scout who is owed money."""
    if not pg.locator('.sq').first.is_visible():
        pg.get_by_role('button', name='Scouts (').click()
    pg.locator('.sq.owed' if owed else '.sq').first.click()

def hold(btn, ms=1300):
    """Press and hold a confirm button. Money and delete buttons ask for about a second of holding instead of a second tap."""
    btn.scroll_into_view_if_needed(); box = btn.bounding_box(); pg = btn.page
    pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); pg.wait_for_timeout(ms); pg.mouse.up()

def open_send(pg, kind='sent', link=None):
    """Open the Send a lead window with its button (it is no longer a tab). The form shows its steps one at a time,
    so this also pastes a link and picks what the scout did (kind='' to stop after the link, kind=None to stop at step 1)."""
    import time as _t
    pg.locator('.sendbtn').first.click(); pg.wait_for_selector('#url')
    if link is not False and not pg.input_value('#url'):
        pg.fill('#url', link or 'https://www.facebook.com/marketplace/item/%d/' % int(_t.time() * 1000)); pg.dispatch_event('#url', 'change')
        pg.wait_for_selector('input[name=lt]', state='visible')
    if kind: pg.check('input[name=lt][value=%s]' % kind)

def close_send(pg):
    pg.get_by_role('button', name='Close').click()
