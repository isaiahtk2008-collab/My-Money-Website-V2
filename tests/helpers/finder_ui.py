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
    """Click a tab. On a phone Announcements is the header bell, and Price targets and Profile are in the account menu."""
    tab = pg.get_by_role('tab', name=name)
    pg.locator('[role=tab]').first.wait_for()
    plain = getattr(name, 'pattern', name)
    if not tab.first.is_visible() and pg.locator('.amore').first.is_visible():   # admin side on a phone
        pg.locator('.amore').click(); pg.get_by_role('menuitem', name=name).click(); return
    if not tab.first.is_visible() and pg.locator('.hbell').first.is_visible():
        if plain.startswith('Announcements'): pg.locator('.hbell').click(); return
        pg.locator('.hacct').click(); pg.get_by_role('menuitem', name=name).click(); return
    tab.first.click()

def status_filter(pg, name):
    """Admin Queue status filter: the count tiles on wide screens, the chips on phones."""
    pg.locator('.tile', has_text=name).or_(pg.locator('.tabs .tab', has_text=name)).first.click()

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

def sign_out(pg):
    """The header Sign out; on a phone it is in the account menu."""
    pg.once('dialog', lambda d: d.accept())   # Sign out asks "Sign out of Finder Portal?"
    b = pg.get_by_role('button', name='Sign out')
    if b.first.is_visible(): b.first.click(); return
    pg.locator('.hacct').click(); pg.get_by_role('menuitem', name='Sign out').click()

def open_help(pg):
    """The ? Help button; on a phone, Help and tour is in the account menu."""
    b = pg.get_by_role('button', name='Help')
    if b.first.is_visible(): b.first.click(); return
    pg.locator('.hacct').click(); pg.get_by_role('menuitem', name='Help and tour').click()
