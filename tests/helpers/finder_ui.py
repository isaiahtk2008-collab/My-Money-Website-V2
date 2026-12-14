# Shared steps for the finder screen tests.
def sign_up(pg, a, username='', password='my-own-password-1'):
    pg.wait_for_selector('#fid'); pg.get_by_role('tab', name='Sign up').click()
    pg.fill('#fid', a['finderId']); pg.fill('#inv', a['inviteCode']); pg.get_by_role('button', name='Continue').click()
    pg.wait_for_selector('#un')
    if username: pg.fill('#un', username)
    pg.get_by_role('button', name='Continue').click()
    pg.get_by_role('button', name='Skip for now').click()
    pg.fill('#pw', password); pg.fill('#pw2', password); pg.check('#cons')
    pg.get_by_role('button', name='Create account').click()
    pg.get_by_role('button', name='Send my first lead').click()

def open_tab(pg, name):
    """Click a tab; on a phone some sit under More."""
    tab = pg.get_by_role('tab', name=name)
    more = pg.locator('.tab.more')
    pg.locator('[role=tab]').first.wait_for()
    if not tab.first.is_visible() and more.first.is_visible(): more.first.click()
    tab.first.click()
