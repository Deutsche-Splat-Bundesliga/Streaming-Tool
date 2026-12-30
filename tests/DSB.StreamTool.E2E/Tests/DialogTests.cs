using System.Text.RegularExpressions;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;

namespace DSB.StreamTool.E2E.Tests;

// Intentionally not [Parallelizable]: this fixture shares the backend's single global
// broadcast-state row with the other E2E fixtures (Dashboard/Sidebar/Overlay). Running fixtures
// concurrently means one fixture's state writes get SignalR-broadcast to every open page and can
// mutate or detach DOM elements another fixture is mid-interaction with - especially under
// WebKit's slower rendering. See #103.
[TestFixture]
public class DialogTests : PageTest
{
    private const string BaseUrl = "http://localhost:4200";

    [SetUp]
    public async Task NavigateToDashboard()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".sidebar")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_OpenButtons_IsVisible()
    {
        await Expect(Page.Locator(".sidebar__button[aria-label='Settings']").First).ToBeVisibleAsync();
        await Expect(Page.Locator(".sidebar__button[aria-label='Colors']")).ToBeVisibleAsync();
    }

    /// <summary>
    /// Opens the unified settings dialog from the sidebar.
    /// </summary>
    private async Task OpenSettingsDialog()
    {
        var settingsButton = Page.Locator(".sidebar__button[aria-label='Settings']");
        await settingsButton.ClickAsync();
        await Expect(Page.Locator("main.settings-dialog")).ToBeVisibleAsync();
    }

    /// <summary>
    /// Selects a category tab inside the open settings dialog by its visible label text.
    /// </summary>
    private async Task SelectSettingsCategory(string categoryLabel)
    {
        var navItem = Page.Locator(".settings-dialog__nav-item", new() { HasTextString = categoryLabel });
        await navItem.ClickAsync();
    }

    [Test]
    public async Task Dialog_TourneySettings_TourneyFormatButtons_Visible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Tournament Settings");

        await Expect(Page.Locator(".tournament-tab__mode-button:has-text('Standard')")).ToBeVisibleAsync();
        await Expect(Page.Locator(".tournament-tab__mode-button:has-text('League')")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_TourneySettings_StartTime_IsVisible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Tournament Settings");

        await Expect(Page.Locator("#start-time")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Streamer_InputAcceptsText()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Streamer & Commentators");

        var streamerInput = Page.Locator("#streamer");
        await streamerInput.ClearAsync();
        await streamerInput.FillAsync("TestStreamer");

        await Expect(streamerInput).ToHaveValueAsync("TestStreamer");
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Commentator1_InputAcceptsText()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Streamer & Commentators");

        var caster1 = Page.Locator("#commentator1");
        await caster1.ClearAsync();
        await caster1.FillAsync("CasterOne");

        await Expect(caster1).ToHaveValueAsync("CasterOne");
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Commentator2_InputAcceptsText()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Streamer & Commentators");

        var caster2 = Page.Locator("#commentator2");
        await caster2.ClearAsync();
        await caster2.FillAsync("CasterTwo");

        await Expect(caster2).ToHaveValueAsync("CasterTwo");
    }

    [Test]
    public async Task Dialog_CommBoxDisplaySettings_ModeButtons_AreVisible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Commentator Box");

        await Expect(Page.Locator(".comm-box-tab__mode-button:has-text('Manual')")).ToBeVisibleAsync();
        await Expect(Page.Locator(".comm-box-tab__mode-button:has-text('Automatic')")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_CommBoxDisplaySettings_ShowCommBoxIntervalInput_IsVisible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Commentator Box");

        await Expect(Page.Locator(".comm-box-tab__input")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ColorSettings_ColorLockToggleSlider_IsVisible()
    {
        var colorsButton = Page.Locator(".sidebar__button[aria-label='Colors']");
        await colorsButton.ClickAsync();
        await Expect(Page.Locator("[id='color-lock'].change-colors-dialog__toggle")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ColorSettings_Colors_HasOptions()
    {
        var colorsButton = Page.Locator(".sidebar__button[aria-label='Colors']");
        await colorsButton.ClickAsync();
        await Expect(Page.Locator(".change-colors-dialog__colors-container")).ToBeVisibleAsync();

        var colorContainers = Page.Locator(".change-colors-dialog__colors-container .change-colors-dialog__color-item");
        var count = await colorContainers.CountAsync();
        Assert.That(count, Is.GreaterThanOrEqualTo(2), "Color options containers should have at least two container with colors.");
    }

    [Test]
    public async Task Dialog_ApiSettings_OpensAndShowsAuthToggle()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("API Settings");

        await Expect(Page.Locator("main.api-tab")).ToBeVisibleAsync();
        await Expect(
            Page.Locator(".api-tab__toggle")
        ).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_CreateKeyForm_IsVisible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("API Settings");

        await Expect(Page.Locator("#key-name")).ToBeVisibleAsync();
        await Expect(Page.Locator("#key-access-level")).ToBeVisibleAsync();
        await Expect(Page.Locator(".api-tab__create-button")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_LogSection_IsVisible()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("API Settings");

        await Expect(Page.Locator(".api-tab__log-list")).ToBeAttachedAsync();
        await Expect(Page.Locator(".api-tab__clear-button")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_CreateKey_RevealsPlaintextKeyOnce()
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("API Settings");

        var nameInput = Page.Locator("#key-name");
        await nameInput.FillAsync("E2E Test Key");

        await Page.Locator(".api-tab__create-button").ClickAsync();

        // Wait for the key creation API response so the plaintext key is revealed.
        await Page.WaitForResponseAsync(response =>
            response.Url.Contains("/api/api-keys") && response.Status == 200);

        // The plaintext key is revealed exactly once and starts with the "stt_" prefix.
        var createdKeyCode = Page.Locator(".api-tab__key-code");
        await Expect(createdKeyCode).ToBeVisibleAsync();
        await Expect(createdKeyCode).ToContainTextAsync("stt_");

        // The key also shows up in the issued-keys list.
        await Expect(
            Page.Locator(".api-tab__key-name", new() { HasTextString = "E2E Test Key" })
        ).ToBeVisibleAsync();

        // Clean up: revoke the key we just created so the test is repeatable.
        await Page.Locator(".api-tab__key-item", new() { HasTextString = "E2E Test Key" })
            .Locator(".api-tab__revoke-button")
            .ClickAsync(new() { Force = true });

        await Expect(
            Page.Locator(".api-tab__key-name", new() { HasTextString = "E2E Test Key" })
        ).ToHaveCountAsync(0);
    }
}