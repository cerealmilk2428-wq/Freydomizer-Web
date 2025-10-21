using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorPages();

// Session for per-user prize lists
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromDays(7);
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
});

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

app.UseStaticFiles();   // serve css/js from wwwroot
app.UseRouting();
app.UseSession();       // enable session

// Redirect root to the spin wheel page so the site opens directly to it
app.Use(async (context, next) =>
{
    if (string.Equals(context.Request.Path, "/", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.Redirect("/SpinWheel");
        return;
    }
    await next();
});

app.MapRazorPages();

app.Run();
