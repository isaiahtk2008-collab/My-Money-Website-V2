# Press-and-hold helper for the dashboard's hold-to-confirm buttons (index.html).
def hold(page, selector, ms=1300):
    b = page.locator(selector).first
    b.scroll_into_view_if_needed()
    box = b.bounding_box()
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    page.mouse.down(); page.wait_for_timeout(ms); page.mouse.up()
