using System.Drawing;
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
        await Expect(Page.Locator(".sidebar__button[aria-label='Tournament Settings']")).ToBeVisibleAsync();
        await Expect(Page.Locator(".sidebar__button[aria-label='Streamer & Commentators']")).ToBeVisibleAsync();
        await Expect(Page.Locator(".sidebar__button[aria-label*='Commentator Box']")).ToBeVisibleAsync();
        await Expect(Page.Locator(".sidebar__button[aria-label='Socials']")).ToBeVisibleAsync();
        await Expect(Page.Locator(".sidebar__button[aria-label='API Settings']")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_TourneySettings_TourneyFormatButtons_Visible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='Tournament Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".tourney-settings-dialog .tourney-settings-dialog__format-button:has-text('Standard')")).ToBeVisibleAsync();
        await Expect(Page.Locator(".tourney-settings-dialog .tourney-settings-dialog__format-button:has-text('League')")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_TourneySettings_StartTime_IsVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='Tournament Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".tourney-settings-dialog .tourney-settings-dialog__input")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Streamer_InputAcceptsText()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='Streamer & Commentators']");
        await dialogOpenButton.ClickAsync();

        var streamerInput = Page.Locator(".streamer-comms-dialog__input[placeholder='Streamer name']");
        await streamerInput.ClearAsync();
        await streamerInput.FillAsync("TestStreamer");

        await Expect(streamerInput).ToHaveValueAsync("TestStreamer");
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Commentator1_InputAcceptsText()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='Streamer & Commentators']");
        await dialogOpenButton.ClickAsync();

        var caster1 = Page.Locator(".streamer-comms-dialog__input[placeholder='Caster 1 name']");
        await caster1.ClearAsync();
        await caster1.FillAsync("CasterOne");

        await Expect(caster1).ToHaveValueAsync("CasterOne");
    }

    [Test]
    public async Task Dialog_StreamerCommsSettings_Commentator2_InputAcceptsText()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='Streamer & Commentators']");
        await dialogOpenButton.ClickAsync();

        var caster2 = Page.Locator(".streamer-comms-dialog__input[placeholder='Caster 2 name']");
        await caster2.ClearAsync();
        await caster2.FillAsync("CasterTwo");

        await Expect(caster2).ToHaveValueAsync("CasterTwo");
    }

    [Test]
    public async Task Dialog_CommBoxDisplaySettings_ModeButtons_AreVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label*='Commentator Box']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".comm-box-settings-dialog__mode-button:has-text('Manual')")).ToBeVisibleAsync();
        await Expect(Page.Locator(".comm-box-settings-dialog__mode-button:has-text('Automatic')")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_CommBoxDisplaySettings_ShowCommBoxIntervalInput_IsVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label*='Commentator Box']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".comm-box-settings-dialog__input")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ColorSettings_ColorLockToggleSlider_IsVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button.sidebar__button--secondary[aria-label='Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator("[id='color-lock'].change-colors-dialog__toggle")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ColorSettings_Colors_HasOptions()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button.sidebar__button--secondary[aria-label='Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".change-colors-dialog__colors-container")).ToBeVisibleAsync();

        var colorContainers = Page.Locator(".change-colors-dialog__colors-container .change-colors-dialog__color-item");
        var count = await colorContainers.CountAsync();
        Assert.That(count, Is.GreaterThanOrEqualTo(2), "Color options containers should have at least two container with colors.");
    }

    [Test]
    public async Task Dialog_ApiSettings_OpensAndShowsAuthToggle()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='API Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator("main.api-settings-dialog")).ToBeVisibleAsync();
        await Expect(
            Page.Locator(".api-settings-dialog__toggle")
        ).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_CreateKeyForm_IsVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='API Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".api-settings-dialog__input")).ToBeVisibleAsync();
        await Expect(Page.Locator(".api-settings-dialog__select")).ToBeVisibleAsync();
        await Expect(Page.Locator(".api-settings-dialog__create-button")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_LogSection_IsVisible()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='API Settings']");
        await dialogOpenButton.ClickAsync();

        await Expect(Page.Locator(".api-settings-dialog__log-list")).ToBeAttachedAsync();
        await Expect(Page.Locator(".api-settings-dialog__clear-button")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dialog_ApiSettings_CreateKey_RevealsPlaintextKeyOnce()
    {
        var dialogOpenButton = Page.Locator(".sidebar__button[aria-label='API Settings']");
        await dialogOpenButton.ClickAsync();

        var nameInput = Page.Locator(".api-settings-dialog__input");
        await nameInput.FillAsync("E2E Test Key");

        await Page.Locator(".api-settings-dialog__create-button").ClickAsync();

        // Wait for the key creation API response so the plaintext key is revealed.
        await Page.WaitForResponseAsync(response =>
            response.Url.Contains("/api/api-keys") && response.Status == 200);

        // The plaintext key is revealed exactly once and starts with the "stt_" prefix.
        var createdKeyCode = Page.Locator(".api-settings-dialog__key-code");
        await Expect(createdKeyCode).ToBeVisibleAsync();
        await Expect(createdKeyCode).ToContainTextAsync("stt_");

        // The key also shows up in the issued-keys list.
        await Expect(
            Page.Locator(".api-settings-dialog__key-name", new() { HasTextString = "E2E Test Key" })
        ).ToBeVisibleAsync();

        // Clean up: revoke the key we just created so the test is repeatable.
        await Page.Locator(".api-settings-dialog__key-item", new() { HasTextString = "E2E Test Key" })
            .Locator(".api-settings-dialog__revoke-button")
            .ClickAsync(new() { Force = true });

        await Expect(
            Page.Locator(".api-settings-dialog__key-name", new() { HasTextString = "E2E Test Key" })
        ).ToHaveCountAsync(0);
    }
}